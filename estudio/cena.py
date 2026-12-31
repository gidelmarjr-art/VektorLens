"""Materiais, montagem e luz de estúdio (Blender/Cycles via módulo bpy). 1 unidade = 1 cm."""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector, Euler
import malha, modelos

E = 0.1


def hexa(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (a,)


def zera(w=1200, h=1200, amostras=96, motor_transp=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "OPTIX"; pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "OPTIX"
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.device = "GPU"; c.samples = amostras; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = "OPTIX"
    c.max_bounces = 14; c.transparent_max_bounces = 24; c.transmission_bounces = 10; c.glossy_bounces = 6
    c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = motor_transp
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.use_persistent_data = True
    mundo(.35)
    return sc


def mundo(f=.35, cor=(1, 1, 1)):
    w = bpy.data.worlds.get("W") or bpy.data.worlds.new("W")
    bpy.context.scene.world = w; w.use_nodes = True
    n = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
    if not w.node_tree.nodes.get("World Output"):
        o = w.node_tree.nodes.new("ShaderNodeOutputWorld"); w.node_tree.links.new(n.outputs[0], o.inputs[0])
    n.inputs[0].default_value = (*cor, 1); n.inputs[1].default_value = f


def novo(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    t = m.node_tree; t.nodes.clear()
    o = t.nodes.new("ShaderNodeOutputMaterial")
    return m, t, o


def princ(nome, cor, rug=.4, metal=0, **k):
    m, t, o = novo(nome)
    b = t.nodes.new("ShaderNodeBsdfPrincipled"); t.links.new(b.outputs[0], o.inputs[0])
    b.inputs["Base Color"].default_value = hexa(cor) if isinstance(cor, str) else cor
    b.inputs["Roughness"].default_value = rug; b.inputs["Metallic"].default_value = metal
    for kk, v in k.items():
        b.inputs[kk.replace("_", " ")].default_value = v
    return m, t, b


def armacao(cor):
    ac = dict(Coat_Weight=.6, Coat_Roughness=.03, IOR=1.5)
    if cor == "preto": return princ("armacao", "#0b0c0d", .16, **ac)[0]
    if cor == "vinho": return princ("armacao", "#4a0d18", .16, Transmission_Weight=.35, **ac)[0]
    if cor == "oliva": return princ("armacao", "#39401f", .18, Transmission_Weight=.30, **ac)[0]
    if cor == "osso": return princ("armacao", "#e2d9c6", .2, Subsurface_Weight=.25, Subsurface_Scale=.15, **ac)[0]
    if cor == "petroleo": return princ("armacao", "#2f7f8c", .05, Transmission_Weight=.93, **ac)[0]
    if cor == "fume": return princ("armacao", "#8d979b", .05, Transmission_Weight=.93, **ac)[0]
    if cor == "ambar": return princ("armacao", "#d0802c", .05, Transmission_Weight=.92, **ac)[0]
    if cor == "tartaruga":
        m, t, b = princ("armacao", "#5a2a10", .12, Transmission_Weight=.35, **ac)
        co = t.nodes.new("ShaderNodeTexCoord")
        mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.8, 1.1, 1.35)
        n1 = t.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 1.15; n1.inputs["Detail"].default_value = 3.5
        n1.inputs["Distortion"].default_value = 1.1
        r = t.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
        e[0].position = .36; e[0].color = hexa("#140803"); e[1].position = .70; e[1].color = hexa("#d08a35")
        for p, c in ((.47, "#3a1607"), (.56, "#8f4715")):
            x = e.new(p); x.color = hexa(c)
        t.links.new(co.outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], n1.inputs["Vector"])
        t.links.new(n1.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs["Base Color"])
        return m
    return metal(cor, "armacao")


def metal(cor, nome="metal"):
    h, r = {"ouro": ("#d9bd86", .17), "aco": ("#c4c8ca", .2), "grafite": ("#3b3f43", .24)}.get(cor, ("#b9bdbf", .2))
    return princ(nome, h, r, 1.0)[0]


LENTES = {  # transmissão por superfície (topo, base) e cor do reflexo antirreflexo
    "transparente": ("#fcfefd", "#fcfefd", "#cfe9e0"),
    "azul": ("#f6f2dc", "#f6f2dc", "#7f86ff"),
    "foto": ("#8b9193", "#a9afb0", "#b9c6ff"),
    "solar": ("#3a4145", "#3a4145", "#ffffff"),
    "degrade": ("#2f3b40", "#dfe6e4", "#ffffff"),
    "solar-ambar": ("#7a4a22", "#8c5a2c", "#ffffff"),
}


def lente_mat(tipo="transparente", altura=4.0, reflexo=1.0):
    a, b_, rc = LENTES[tipo]
    m, t, o = novo("lente")
    tr = t.nodes.new("ShaderNodeBsdfTransparent"); gl = t.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.0; gl.inputs["Color"].default_value = hexa(rc)
    mx = t.nodes.new("ShaderNodeMixShader"); fr = t.nodes.new("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.45
    ml = t.nodes.new("ShaderNodeMath"); ml.operation = "MULTIPLY"; ml.inputs[1].default_value = reflexo
    if a == b_:
        tr.inputs[0].default_value = hexa(a)
    else:
        co = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ")
        mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -altura * .42; mr.inputs[2].default_value = altura * .38
        r = t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = hexa(b_); r.color_ramp.elements[1].color = hexa(a)
        t.links.new(co.outputs["Object"], sp.inputs[0]); t.links.new(sp.outputs[2], mr.inputs[0])
        t.links.new(mr.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], tr.inputs[0])
    t.links.new(fr.outputs[0], ml.inputs[0]); t.links.new(ml.outputs[0], mx.inputs[0])
    t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
    return m


_cache = {}


def monta(slug, cor=None, lente="transparente", passo=.35, haste_fechada=False, reflexo=1.0):
    """Cria o óculos e devolve um Empty pai. Origem no centro da ponte."""
    md = modelos.POR_SLUG[slug]; cor = cor or md["cores"][0]
    if (slug, passo) not in _cache:
        _cache[(slug, passo)] = malha.pecas(md, passo)
    acet = md["tipo"] in ("acetato", "misto")
    cor_metal = cor if not acet else ("ouro" if cor in ("tartaruga", "ambar", "vinho", "oliva") else "aco")
    mats = dict(armacao=armacao(cor) if acet else None, metal=metal(cor_metal), marca=metal(cor_metal, "marca"),
                lente=lente_mat(lente, md["B"] * E, reflexo),
                ponteira=armacao({"ouro": "tartaruga", "aco": "preto", "grafite": "preto"}.get(cor, "preto")),
                borda=princ("borda", "#cfe3dd", .25, Transmission_Weight=.5, IOR=1.5)[0],
                plaqueta=princ("plaqueta", "#e9efee", .12, Transmission_Weight=.9, IOR=1.42)[0])
    pai = bpy.data.objects.new(slug, None); bpy.context.collection.objects.link(pai)
    for i, (g, V, F, N_) in enumerate(_cache[(slug, passo)]):
        me = bpy.data.meshes.new(f"{g}_{i}")
        me.from_pydata((np.asarray(V) * E).tolist(), [], [tuple(int(k) for k in f) for f in F]); me.validate(); me.update()
        me.polygons.foreach_set("use_smooth", [g != "marca"] * len(me.polygons))
        if N_ is not None and len(N_) == len(me.vertices):
            me.normals_split_custom_set_from_vertices(N_.tolist())
        elif g != "marca":
            me.set_sharp_from_angle(angle=math.radians(50))
        ob = bpy.data.objects.new(f"{slug}_{g}_{i}", me); bpy.context.collection.objects.link(ob)
        ob.parent = pai; me.materials.append(mats[g]); ob["grupo"] = g
    return pai


def pousa(pai, z=0.0):
    """Apoia o óculos aberto numa superfície: aros + ponteiras tocando em z."""
    P = np.vstack([np.array([v.co for v in o.data.vertices]) for o in pai.children])
    fr = P[P[:, 1] < 2.0]; tr = P[P[:, 1] > 9]
    a = fr[fr[:, 2].argmin()]
    ang = 0.0
    for _ in range(12):
        c, s = math.cos(ang), math.sin(ang)
        R = lambda Q: np.stack([Q[:, 1] * c - Q[:, 2] * s, Q[:, 1] * s + Q[:, 2] * c], 1)
        f, t = R(fr), R(tr); i, j = f[:, 1].argmin(), t[:, 1].argmin()
        ang -= (t[j, 1] - f[i, 1]) / (t[j, 0] - f[i, 0])
    c, s = math.cos(ang), math.sin(ang)
    zmin = (P[:, 1] * s + P[:, 2] * c).min()
    pai.rotation_euler = (ang, 0, 0); pai.location = (0, 0, z - zmin)
    return pai


def gira(pai, graus):
    pai.matrix_world = Matrix.Rotation(math.radians(graus), 4, "Z") @ pai.matrix_basis


def luz(pos, alvo, tam, pot, cor=(1, 1, 1), tamy=None, forma="RECTANGLE", spread=180, camera=False):
    l = bpy.data.lights.new("L", "AREA"); l.shape = forma; l.size = tam
    if forma in ("RECTANGLE", "ELLIPSE"): l.size_y = tamy or tam
    l.energy = pot; l.color = cor; l.spread = math.radians(spread)
    o = bpy.data.objects.new("L", l); bpy.context.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = camera
    return o


def sol(dir_, forca, cor=(1, 1, 1), ang=.6):
    l = bpy.data.lights.new("S", "SUN"); l.energy = forca; l.color = cor; l.angle = math.radians(ang)
    o = bpy.data.objects.new("S", l); bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(dir_).to_track_quat("-Z", "Y").to_euler()
    return o


def camera(pos, alvo, mm=100, foco=None, f=None, rolo=0):
    c = bpy.data.cameras.new("C"); c.lens = mm; c.clip_end = 5000; c.clip_start = .5
    o = bpy.data.objects.new("C", c); bpy.context.collection.objects.link(o); o.location = pos
    q = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y")
    o.rotation_euler = q.to_euler()
    if rolo: o.rotation_euler = (q.to_matrix() @ Matrix.Rotation(math.radians(rolo), 3, "Z")).to_euler()
    if f:
        c.dof.use_dof = True; c.dof.aperture_fstop = f * .01  # cena em cm: o diafragma do Blender assume metros
        c.dof.focus_distance = (Vector(foco or alvo) - Vector(pos)).length
    bpy.context.scene.camera = o
    return o


def plano(tam, mat, pos=(0, 0, 0), rot=(0, 0, 0), tamy=None):
    a, b = tam / 2, (tamy or tam) / 2
    me = bpy.data.meshes.new("P"); me.from_pydata([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    o = bpy.data.objects.new("P", me); bpy.context.collection.objects.link(o)
    o.location = pos; o.rotation_euler = [math.radians(r) for r in rot]; me.materials.append(mat)
    return o


def ciclorama(mat, prof=60, alt=140, larg=600, raio=40):
    """Fundo infinito: chão que sobe em curva."""
    pts = [(-400, 0), (prof, 0)] + [(prof + raio * math.sin(a), raio - raio * math.cos(a)) for a in np.linspace(.05, math.pi / 2, 24)] + [(prof + raio, alt + 200)]
    V = [(x, y, z) for y, z in pts for x in (-larg, larg)]
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]
    me = bpy.data.meshes.new("Cic"); me.from_pydata(V, [], F); me.polygons.foreach_set("use_smooth", [True] * len(F))
    o = bpy.data.objects.new("Cic", me); bpy.context.collection.objects.link(o); me.materials.append(mat)
    return o


def salva(caminho, qual=92):
    sc = bpy.context.scene; im = sc.render.image_settings
    if caminho.endswith(".png"):
        im.file_format = "PNG"; im.color_mode = "RGBA"
    else:
        im.file_format = "JPEG"; im.color_mode = "RGB"; im.quality = qual
    sc.render.filepath = caminho
    bpy.ops.render.render(write_still=True)
