"""Todas as fotos do site. Uso: python fotografar.py <saida> [--previa] tomada [tomada...]
Tomadas: packs hero cenas (ou o nome de uma cena)."""
import math, os, sys, time
import bpy, numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cena, malha, modelos
from cena import princ, plano, luz, sol, camera, monta, pousa, gira, novo, hexa

PREVIA = "--previa" in sys.argv
SAIDA = sys.argv[1]
FINOS = .45 if PREVIA else .28


def tela(w, h, am=200, **k):
    f = .36 if PREVIA else 1
    return cena.zera(int(w * f), int(h * f), 24 if PREVIA else am, **k)


def foto(nome, ext="jpg"):
    cena.salva(f"{SAIDA}/{nome}.{ext}")


# ---------- adereços ----------
def mineral(nome, cor, cor2, esc=.12, relevo=.25, rug=.75, fino=3.0):
    m, t, b = princ(nome, cor, rug)
    co = t.nodes.new("ShaderNodeTexCoord")
    n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = esc; n.inputs["Detail"].default_value = 8; n.inputs["Roughness"].default_value = .62
    n2 = t.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = fino; n2.inputs["Detail"].default_value = 6
    r = t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = hexa(cor); r.color_ramp.elements[1].color = hexa(cor2)
    r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .68
    bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = relevo; bp.inputs["Distance"].default_value = .12
    for a in (n, n2): t.links.new(co.outputs["Object"], a.inputs["Vector"])
    t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs["Base Color"])
    t.links.new(n2.outputs[0], bp.inputs["Height"]); t.links.new(bp.outputs[0], b.inputs["Normal"])
    return m


def tecido(cor, esc=9.0):
    m, t, b = princ("tecido", cor, .9, Sheen_Weight=.4)
    co = t.nodes.new("ShaderNodeTexCoord"); soma = t.nodes.new("ShaderNodeMath"); soma.operation = "ADD"
    for i, d in enumerate(("X", "Y")):
        w = t.nodes.new("ShaderNodeTexWave"); w.bands_direction = d; w.inputs["Scale"].default_value = esc; w.inputs["Distortion"].default_value = 1.2; w.inputs["Detail"].default_value = 2
        t.links.new(co.outputs["Object"], w.inputs["Vector"]); t.links.new(w.outputs[1], soma.inputs[i])
    bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .35; bp.inputs["Distance"].default_value = .05
    t.links.new(soma.outputs[0], bp.inputs["Height"]); t.links.new(bp.outputs[0], b.inputs["Normal"])
    return m


def vidro(cor="#ffffff", rug=0.0, ior=1.46):
    m, t, o = novo("vidro")
    g = t.nodes.new("ShaderNodeBsdfPrincipled"); g.inputs["Base Color"].default_value = hexa(cor); g.inputs["Roughness"].default_value = rug
    g.inputs["Transmission Weight"].default_value = 1; g.inputs["IOR"].default_value = ior
    tr = t.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = hexa(cor)
    lp = t.nodes.new("ShaderNodeLightPath"); mx = t.nodes.new("ShaderNodeMixShader")
    t.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0]); t.links.new(g.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
    return m


def bloco(dim, pos, mat, rot=0, chanfro=.12):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=(0, 0, math.radians(rot)))
    o = bpy.context.object; o.scale = dim; bpy.ops.object.transform_apply(scale=True, location=False, rotation=False)
    b = o.modifiers.new("b", "BEVEL"); b.width = chanfro; b.segments = 5
    o.data.materials.append(mat); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    o.modifiers.new("w", "WEIGHTED_NORMAL")
    return o


def torno(perfil, pos, mat, n=96):
    V, F = [], []
    for r, z in perfil:
        for k in range(n):
            a = 2 * math.pi * k / n; V.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(len(perfil) - 1):
        for k in range(n):
            F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    me = bpy.data.meshes.new("T"); me.from_pydata(V, [], F); me.polygons.foreach_set("use_smooth", [True] * len(F)); me.set_sharp_from_angle(angle=.8)
    o = bpy.data.objects.new("T", me); bpy.context.collection.objects.link(o); o.location = pos; me.materials.append(mat)
    return o


def copo(pos, nivel=6.5):
    torno([(0, 0), (3.2, 0), (3.45, .2), (3.7, 9.6), (3.62, 9.7), (3.5, 9.6), (3.2, 1.0), (0, .9)], pos, vidro("#f4fbfa"))
    f = 3.2 + .3 * (nivel - 1) / 8.6
    torno([(0, 1.02), (3.18, 1.02), (f - .03, nivel), (0, nivel)], pos, vidro("#eaf7f6", ior=1.33))


def livro(pos, dim=(15, 21, 2.2), capa="#1f3a40", rot=0):
    c = princ("capa", capa, .55)[0]; pg = princ("pg", "#ebe6da", .8)[0]
    w, d, h = dim; x, y, z = pos; a = math.radians(rot)
    bloco((w, d, .18), (x, y, z + .09), c, rot, .05); bloco((w, d, .18), (x, y, z + h - .09), c, rot, .05)
    bloco((w - .5, d - .6, h - .36), (x, y, z + h / 2), pg, rot, .03)
    bloco((.2, d, h), (x - math.cos(a) * w / 2, y - math.sin(a) * w / 2, z + h / 2), c, rot, .08)


def recorte(dir_, alvo, tipo="persiana", dist=120, **k):
    """Gobo: peças opacas entre o sol e a cena (persiana, janela, fenda)."""
    m = princ("gobo", "#000000", 1)[0]
    d = Vector(dir_).normalized(); q = d.to_track_quat("-Z", "Y"); base = Vector(alvo) - d * dist
    def pl(u, v, w, h):
        o = plano(w, m, tamy=h); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q
        o.location = base + q @ Vector((u, v, 0)); o.visible_camera = False; o.visible_glossy = False; o.visible_diffuse = False
    if tipo == "persiana":
        p, w = k.get("passo", 3.0), k.get("larg", 1.7)
        for i in range(-24, 25): pl(0, i * p, 200, w)
        for s in (-1, 1): pl(s * (k.get("vao", 26) + 150), 0, 300, 300)
    if tipo == "janela":
        w, h, t = k.get("w", 13), k.get("h", 17), k.get("t", 1.4)
        for u in (-1, 0, 1): pl(u * (w + t), 0, t, 3 * h)
        for v in (-1, 0, 1): pl(0, v * (h + t), 3 * w, t)
        for s in (-1, 1): pl(s * (w + t + 100), 0, 200, 600); pl(0, s * (h + t + 100), 600, 200)
    if tipo == "fenda":
        w, h = k.get("w", 30), k.get("h", 9); r = k.get("rot", 0)
        for s in (-1, 1): pl(s * (w / 2 + 100), 0, 200, 600); pl(0, s * (h / 2 + 100), 600, 200)


# ---------- packshots ----------
SOL = {"apice": "solar", "zenite": "degrade", "tangente": "degrade", "nadir": "solar", "orbita": "solar-ambar", "eixo": "solar",
       "prisma": "solar", "meridiano": "solar-ambar", "azimute": "solar", "foco": "degrade",
       "vertice": "solar", "paralelo": "degrade", "radiano": "solar-ambar", "solsticio": "degrade", "arco": "solar"}


def estudio(solar=False):
    bpy.context.scene.view_settings.exposure = .42
    m = princ("chao", "#dde4e3", .62)[0]; cena.ciclorama(m); cena.mundo(.28)
    luz((-18, 22, 78), (0, 6, 0), 80, 52000, tamy=50)
    luz((-70, -30, 26), (0, 0, 2), 9, 9500, tamy=80)
    luz((80, 10, 40), (0, 0, 2), 12, 3500, tamy=90)
    if not solar: luz((-20, -190, 52), (0, 0, 2), 150, 9000, tamy=18)
    else: luz((-150, -120, 60), (0, 0, 2), 60, 16000, tamy=120)


def packs(quais=None):
    for md in modelos.MODELOS:
        s = md["slug"]
        if quais and s not in quais: continue
        for i, cor in enumerate(md["cores"]):
            vis = [("frente", "transparente")] + ([("solar", SOL[s]), ("perfil", "transparente")] if i == 0 else [])
            for v, le in vis:
                if s == "foco" and v != "solar": le = "foto"
                tela(1200, 1200, 128); estudio(v == "solar"); o = monta(s, cor, le, FINOS); pousa(o)
                if v == "perfil": gira(o, -34); camera((0, -95, 27), (1.6, 4, 1.4), 128)
                else: camera((0, -95, 8), (0, 0, 2.2), 172)
                foto(f"{s}-{cor}-{v}")
                print("ok", s, cor, v, flush=True)


# ---------- hero: sequência que acompanha o mouse ----------
def ceu(baixo=.06, alto=1.5, cor=(.82, .93, .96)):
    """Mundo em degradê vertical: dá volume às faces planas do acetato polido."""
    cena.mundo(1, cor); t = bpy.context.scene.world.node_tree
    co = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); mr = t.nodes.new("ShaderNodeMapRange")
    mr.interpolation_type = "SMOOTHSTEP"
    for k, v in ((1, -.02), (2, .42), (3, baixo), (4, alto)): mr.inputs[k].default_value = v
    t.links.new(co.outputs["Generated"], sp.inputs[0]); t.links.new(sp.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], t.nodes["Background"].inputs[1])


def hero(n=33, larg=2000, alt=900):
    tela(larg, alt, 110, motor_transp=True); ceu()
    import interior                       # o mesmo modelo por peças da abertura (montagem.py): o último quadro dela é o quadro central daqui
    o = bpy.data.objects.new("eixo", None); bpy.context.collection.objects.link(o)
    for p in interior.pecas_eixo(FINOS):
        for x in p["obs"]:
            x.parent = o
            if p["nome"] == "lente": x.visible_glossy = False
    luz((-30, -20, 60), (0, 0, 0), 60, 26000, tamy=24)
    interior.sem_lente([luz((-85, -30, 10), (0, 0, 0), 10, 15000, tamy=90, cor=(.86, .95, 1)), luz((85, -20, 16), (0, 0, 0), 10, 11000, tamy=90, cor=(1, .93, .82))])
    luz((0, 60, 40), (0, 6, 0), 90, 16000, tamy=20)
    camera((0, -110, 4), (0, 0, .2), 178)
    quadros = [0, n // 2, n - 1] if PREVIA else range(n)
    for i in quadros:
        t = i / (n - 1) * 2 - 1
        o.matrix_world = Matrix.Translation((0, 1.0, 0)) @ Matrix.Rotation(math.radians(34 * t), 4, "Z") @ Matrix.Rotation(math.radians(-5), 4, "X") @ Matrix.Translation((0, -1.0, 0))
        foto(f"hero-{i:02d}", "png")
    print("ok hero", flush=True)


# ---------- cenas ----------
def c_manha():
    tela(1920, 1200, 140); cena.mundo(.16, (.62, .78, 1))
    ch = plano(500, tecido("#b9c7cd", 5)); d = (.62, .55, -.42)
    livro((-1, 5, 0), (17, 23, 2.4), "#28525a", 14); livro((-.4, 4.6, 2.4), (14.5, 20, 1.6), "#d8d2c2", 4)
    o = monta("meridiano", "ambar", "transparente", FINOS); pousa(o, 4.0); gira(o, 24); o.location.x += 0
    sol(d, 7.5, (1, .80, .58), .7); recorte(d, (0, 2, 3), "persiana", passo=4.2, larg=2.0, vao=30)
    camera((-34, -62, 30), (1, 3, 5.2), 74, (0, -2, 5), 9); foto("dia-1")


def c_trabalho():
    tela(1920, 1200, 140); cena.mundo(.30, (.78, .88, 1))
    plano(500, mineral("concreto", "#8d9492", "#b3b9b6", .10, .22)); d = (-.70, .42, -.62)
    pap = princ("papel", "#eef0ec", .8)[0]
    for i in range(7): bloco((21, 29.7, .06), (6 + .25 * math.sin(i * 2), 9 + .2 * math.cos(i * 3), .04 + i * .07), pap, -12 + 1.1 * math.sin(i * 5), .01)
    bloco((5.5, 5.5, 5.5), (-15, 13, 2.75), vidro("#9fc8c9"), 22, .15)
    o = monta("eixo", "preto", "transparente", FINOS); pousa(o, .52); gira(o, -20); o.location.x += 2
    sol(d, 6, (1, .95, .86), .8); recorte(d, (2, 4, 0), "janela", w=17, h=19, t=1.8)
    camera((22, -64, 34), (0, 3, 2.4), 72, (2, -1, 2), 10); foto("dia-2")


def c_rua():
    tela(1920, 1200, 140); cena.mundo(.32, (.55, .74, 1))
    t = mineral("terra", "#743527", "#8b4636", .09, .35)
    plano(500, t); bloco((200, 60, 12), (0, 34, 6), t, 0, .5); bloco((200, 60, 12), (0, 64, 18), t, 0, .5)
    o = monta("apice", "preto", "solar", FINOS, reflexo=1.8); pousa(o, 12); gira(o, 26); o.location.y += 8.5; o.location.x += 3
    sol((.52, .50, -.92), 6.2, (1, .94, .84), .4)
    camera((-27, -46, 25), (1.5, 6, 13.4), 70, (3, 6, 14), 13); foto("dia-3")


def c_mesa():
    tela(1920, 1200, 160); cena.mundo(.26, (.9, .96, 1))
    plano(500, princ("mesa", "#e8ecea", .35, Coat_Weight=.3)[0]); d = (-.75, -.30, -.50)
    copo((-9, 9, 0)); copo((-1.5, 15, 0), 4.5)
    bloco((8, 8, 1.1), (14, 11, .55), vidro("#e9b92b"), 30, .1)
    o = monta("prisma", "ouro", "transparente", FINOS); pousa(o); gira(o, 18); o.location.x += 5; o.location.y -= 2
    sol(d, 5.0, (1, .96, .90), 1.0)
    camera((-14, -66, 25), (1, 3, 3.4), 72, (4, -4, 2), 10); foto("dia-4")


def c_volta():
    tela(1920, 1200, 140); cena.mundo(.22, (.45, .62, .85))
    p = mineral("petroleo", "#1f4a53", "#2c616b", .10, .3); plano(500, p); plano(500, p, (0, 26, 0), (90, 0, 0))
    d = (.80, .62, -.20)
    bloco((60, 14, 7), (4, 16, 3.5), p, 0, .3)
    o = monta("zenite", "ouro", "degrade", FINOS, reflexo=1.6); pousa(o, 7); gira(o, 20); o.location.y += 12; o.location.x += 3
    sol(d, 8.5, (1, .58, .28), .7); recorte(d, (4, 12, 9), "fenda", w=46, h=17)
    camera((-12, -66, 17), (3, 10, 10), 74, (3, 11, 10), 11); foto("dia-5")


def c_noite():
    tela(1920, 1200, 160); cena.mundo(.06, (.4, .6, 1))
    plano(500, princ("laca", "#0a1114", .09, Coat_Weight=1.0)[0]); plano(500, princ("par", "#0b1a1f", .8)[0], (0, 60, 0), (90, 0, 0))
    o = monta("orbita", "tartaruga", "transparente", FINOS, reflexo=1.4); pousa(o); gira(o, -26)
    luz((40, 30, 24), (0, 0, 2), 20, 9000, (.30, .62, 1), 50); luz((-34, 16, 12), (0, 0, 2), 8, 5200, (1, .62, .28), 26)
    luz((0, 6, 50), (0, 0, 0), 34, 9000, (1, .86, .7)); luz((10, -120, 30), (0, 0, 2), 50, 6500, (.7, .88, 1), 12)
    for x, c in ((-26, (1, .55, .2)), (-12, (1, .8, .5)), (9, (.3, .7, 1)), (25, (.2, .5, 1)), (38, (1, .6, .3))):
        luz((x, 56, 7 + abs(x) % 9), (x, -50, 6), 1.5, 260, c, 1.5, "DISK", camera=True)
    camera((15, -62, 7.5), (0, 2, 4.4), 76, (1, -2, 2), 5.0); foto("dia-6")


def c_faixa():
    tela(2400, 1500, 140); cena.mundo(.05, (.6, .8, 1))
    plano(600, mineral("ardosia", "#0f2227", "#1b363d", .16, .55, .32))
    o = monta("apice", "preto", "solar", FINOS, reflexo=2.2); pousa(o); gira(o, 33); o.location.x += 3
    luz((64, 58, 44), (2, 2, 0), 30, 30000, (1, .74, .45), 50); luz((-60, 20, 40), (0, 0, 0), 20, 13000, (.45, .8, .92), 60)
    luz((-10, -80, 60), (0, 0, 0), 60, 2600, (.7, .9, 1), 12)
    camera((-22, -46, 23), (1.8, 2.2, 1.4), 74, (-1, -3, 2.6), 10); bpy.context.scene.view_settings.exposure = .45; foto("faixa")


def _carta(y, z0, k=1.0, mat=None):
    mat = mat or princ("tinta", "#0c1416", .7)[0]
    z = z0
    for txt, h in (("V", 15), ("E K", 10.5), ("T O R", 7.6), ("L E N S", 5.4), ("F O C O V", 3.8), ("N I T I D E Z", 2.7)):
        c = bpy.data.curves.new("t", "FONT"); c.body = txt; c.size = h * 1.38 * k; c.align_x = "CENTER"; c.align_y = "BOTTOM_BASELINE"; c.offset = .012 * h
        o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (17, y, z - h * k); c.materials.append(mat)
        z -= h * k + 4.2 * k


def c_receita():
    def fundo():
        w = princ("parede", "#d9dfd9", .8)[0]; plano(900, w, (0, 90, 0), (90, 0, 0)); _carta(89.5, 34, 1.15)
        cena.mundo(.55, (.92, .97, 1)); luz((-120, 20, 70), (20, 90, 0), 60, 160000, (1, .95, .86), 90)
    cam = ((0, -37, .4), (0, 0, .2))
    tela(2400, 1500, 64); fundo(); camera(*cam, 70); foto("_carta-nitida", "png")
    tela(2400, 1500, 140); fundo()
    o = monta("eixo", "tartaruga", "transparente", FINOS, reflexo=.8)
    o.matrix_world = Matrix.Translation((3.5, 0, .2)) @ Matrix.Rotation(math.radians(-9), 4, "Z") @ Matrix.Rotation(math.radians(-3), 4, "X")
    # dentro da lente a carta aparece em foco: textura em coordenada de janela, levemente ampliada
    im = bpy.data.images.load(os.path.abspath(f"{SAIDA}/_carta-nitida.png"))
    m, t, out = novo("nitida"); e = t.nodes.new("ShaderNodeEmission"); tx = t.nodes.new("ShaderNodeTexImage"); tx.image = im; tx.extension = "EXTEND"
    co = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.vector_type = "TEXTURE"
    mp.inputs["Scale"].default_value = (1.05, 1.05, 1); mp.inputs["Location"].default_value = (-.03, -.03, 0)
    t.links.new(co.outputs["Window"], mp.inputs[0]); t.links.new(mp.outputs[0], tx.inputs[0]); t.links.new(tx.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], out.inputs[0])
    md = modelos.POR_SLUG["eixo"]
    for lado in (-1, 1):
        V, F = malha.lente(md, lado, 6, 160, .1); me = bpy.data.meshes.new("n"); V = V.copy(); V[:, 1] += 1.4
        me.from_pydata((V * cena.E).tolist(), [], [tuple(int(a) for a in f) for f in F]); me.materials.append(m)
        q = bpy.data.objects.new("n", me); bpy.context.collection.objects.link(q); q.parent = o
    luz((-50, -30, 40), (4, 0, 0), 30, 14000, (1, .96, .9), 60); luz((60, -20, 10), (4, 0, 0), 10, 7000, (.85, .95, 1), 70); luz((0, -90, 40), (4, 0, 0), 90, 5000, tamy=12)
    camera(*cam, 70, (4, -.4, .5), 7); foto("receita")


# macros
def _macro(nome, slug, cor, le, giro, cam, alvo, mm, foco, f, fundo=("#5d6f6d", "#2a3a3c"), w=1400, h=900, inclina=0):
    tela(w, h, 140); cena.mundo(.12); cena.ciclorama(princ("f", fundo[0], .7)[0], prof=26, raio=30)
    o = monta(slug, cor, le, .2 if not PREVIA else .4, reflexo=1.3); pousa(o); gira(o, giro)
    luz((-40, 10, 46), (0, 0, 2), 30, 17000, (1, .97, .92), 44); luz((46, -20, 20), (0, 0, 2), 6, 5200, (.8, .94, 1), 60); luz((0, -70, 30), (0, 0, 2), 60, 2600, tamy=8)
    camera(cam, alvo, mm, foco, f); foto(nome); print("ok", nome, flush=True)


def c_det1(): _macro("detalhe-acetato", "eixo", "tartaruga", "transparente", -30, (18, -38, 12), (5.0, -1.6, 3.6), 120, (6.0, -3.6, 4.1), 15, ("#c9b79b", ""))
def c_det2(): _macro("detalhe-dobradica", "azimute", "oliva", "transparente", 150, (-24, -36, 15), (-3.6, -2.0, 3.6), 120, (-5.4, -3.2, 3.8), 16, ("#7f9a9c", ""))
def c_det3(): _macro("detalhe-perfil", "apice", "vinho", "solar", -90, (-4, -80, 4), (6.4, 0, 2.5), 122, (4, -6, 3), 22, ("#a9b7b5", ""))
def c_det4(): _macro("detalhe-lente", "foco", "aco", "foto", -24, (12, -34, 11), (4.4, -1.4, 2.2), 96, (4.6, -2.4, 2.2), 12, ("#24444b", ""))


def c_som():
    """Óculos sobre areia com ondas concêntricas: o som aberto das hastes."""
    tela(1400, 1640, 140); cena.mundo(.22, (.8, .9, 1)); n = 700 if not PREVIA else 360; L = 90
    x = np.linspace(-L / 2, L / 2, n); X, Y = np.meshgrid(x, x)
    Z = np.zeros_like(X)
    for cx, cy in ((-6.2, 5.0), (6.2, 5.0)):
        r = np.hypot(X - cx, Y - cy); Z += .30 * np.sin(r * 2.3) * np.exp(-r / 15) * np.clip(r / 3, 0, 1)
    V = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1); i = np.arange(n * n).reshape(n, n)
    F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("areia"); me.from_pydata(V.tolist(), [], F.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(F))
    a = bpy.data.objects.new("areia", me); bpy.context.collection.objects.link(a); me.materials.append(mineral("areia", "#cfd6d2", "#dde3df", .3, .5, .95, 9))
    o = monta("eixo", "preto", "transparente", FINOS); pousa(o, .12); gira(o, 0)
    sol((.72, .30, -.36), 5.2, (1, .93, .82), .6); camera((0, -34, 74), (0, 5.5, 0), 86); foto("recurso-som")


def c_lentes():
    tela(1400, 1640, 140); cena.mundo(.2); plano(500, princ("mesa", "#ccd5d3", .5)[0])
    md = modelos.POR_SLUG["meridiano"]
    for k, le in enumerate(("transparente", "azul", "foto", "degrade", "solar")):
        V, F = malha.lente(md, 1, 14, 200, 2.0); V = V - V.mean(0); V *= cena.E
        me = bpy.data.meshes.new("l"); me.from_pydata(V.tolist(), [], [tuple(int(a) for a in f) for f in F]); me.polygons.foreach_set("use_smooth", [True] * len(F)); me.set_sharp_from_angle(angle=.8)
        o = bpy.data.objects.new("l", me); bpy.context.collection.objects.link(o); me.materials.append(cena.lente_mat(le, 4.2, 1.4))
        o.location = (-7.4 + k * 3.7, k * 3.4 - 7, 2.12); o.rotation_euler = (math.radians(-4), 0, math.radians(8))
    sol((-.30, -.66, -.42), 4.2, (1, .95, .88), .5); luz((-50, -40, 40), (0, 0, 2), 24, 5000, tamy=60)
    camera((-10, -50, 24), (-.4, -2.6, .8), 78, (-1, -1, 2), 16); foto("recurso-lentes")


def c_privado():
    tela(1400, 1640, 140); cena.mundo(.35, (.85, .95, 1)); cena.ciclorama(princ("f", "#8fa9aa", .7)[0], prof=40)
    o = monta("nadir", "osso", "solar", FINOS); pousa(o); gira(o, 14); o.location.x += 1.5; o.location.y += 5
    bloco((13, .8, 17), (-4.0, -4.5, 8.5), vidro("#dff0ee", .22), 0, .12)
    luz((-30, 30, 60), (0, 0, 0), 50, 30000, tamy=50); luz((60, -10, 30), (0, 0, 3), 12, 6000, (1, .85, .6), 60)
    camera((0, -74, 15), (0, 0, 4.4), 100, (3, 1, 3), 20); foto("recurso-privado")


def c_voz():
    tela(1400, 1640, 140); cena.mundo(.26, (.7, .9, 1)); cena.ciclorama(princ("f", "#1d3a41", .7)[0], prof=30)
    o = monta("tangente", "preto", "degrade", FINOS, reflexo=1.6); pousa(o); gira(o, -52)
    luz((-34, 22, 40), (0, 0, 2), 14, 17000, (.75, .93, 1), 70); luz((50, 10, 20), (0, 0, 2), 6, 9000, (1, .8, .5), 60); luz((0, -80, 40), (0, 0, 0), 70, 2600, tamy=10)
    camera((8, -47, 11), (2.6, 0, 1.2), 74, (1, -4, 3), 11); bpy.context.scene.view_settings.exposure = .35; foto("recurso-voz")


def _mono(nome, slug, cor, le, a, b, giro, luzc):
    tela(1400, 1720, 140); cena.mundo(.3, (1, .97, .95)); p = mineral("mono", a, b, .08, .18); plano(500, p); plano(500, p, (0, 34, 0), (90, 0, 0))
    bloco((13, 13, 9), (0, 6, 4.5), p, 18, .25); bloco((9, 9, 17), (12, 16, 8.5), p, -8, .25)
    o = monta(slug, cor, le, FINOS, reflexo=1.4); pousa(o, 9); gira(o, giro); o.location.y += 2.5
    sol((.66, .56, -.62), 6.0, luzc, .5); camera((-13, -70, 24), (1.2, 4, 9.2), 82, (0, 1, 10), 14); foto(nome)


def c_ed1(): _mono("editorial-tangente", "tangente", "vinho", "degrade", "#8f2433", "#a93444", 24, (1, .92, .86))
def c_ed2(): _mono("editorial-nadir", "nadir", "osso", "solar", "#c99a1e", "#dcae35", 20, (1, .96, .88))


def c_capa():
    """Os 15 modelos de cima, em duas fileiras desencontradas: o cartão largo que fecha a vitrine."""
    tela(2520, 1080, 140); cena.mundo(.35); plano(500, princ("m", "#24464e", .55)[0])
    for i, md in enumerate(modelos.MODELOS):
        o = monta(md["slug"], None, "solar" if md["slug"] in ("apice", "nadir", "solsticio") else "transparente", FINOS); pousa(o)
        k = i // 2; o.location.x += (k - 3.5) * 19 if i % 2 == 0 else (k - 3) * 19; o.location.y += (1 - i % 2) * 24 - 18
    sol((.5, .35, -.75), 4.6, (1, .95, .88), .6); luz((0, 0, 120), (0, 0, 0), 120, 60000)
    camera((0, -33, 188), (0, 0, 0), 42); foto("colecao")


CENAS = [c_manha, c_trabalho, c_rua, c_mesa, c_volta, c_noite, c_faixa, c_receita, c_det1, c_det2, c_det3, c_det4, c_som, c_lentes, c_privado, c_voz, c_ed1, c_ed2, c_capa]

if __name__ == "__main__":
    os.makedirs(SAIDA, exist_ok=True)
    for a in [x for x in sys.argv[2:] if not x.startswith("--")]:
        t = time.time()
        if a.startswith("packs"): packs(a.split(":")[1].split(",") if ":" in a else None)
        elif a == "hero": hero()
        else:
            for c in CENAS:
                if a == "cenas" or c.__name__ == "c_" + a:
                    t1 = time.time()
                    try: c()
                    except Exception as e: import traceback; traceback.print_exc()
                    print("ok", c.__name__, round(time.time() - t1, 1), flush=True)
        print("fim", a, round(time.time() - t, 1), flush=True)
