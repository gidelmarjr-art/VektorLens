"""O Eixo por dentro: a armação separada em peças de verdade, para a montagem da abertura e para a hero.
Medidas em mm, como em malha.py. Cada peça é dict(nome, lado, obs, centro); as da haste vão com sub=True."""
import math, os, tempfile
import bpy, numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont
import cena, malha, modelos
from cena import princ, novo, hexa

E = .1
S0, S1, CORTE = 13.0, 80.0, 86.0   # trecho com tampa e ponto em que a ponteira encaixa
TEX = os.path.join(tempfile.gettempdir(), "vektorlens_tex"); os.makedirs(TEX, exist_ok=True)


# ---------- malhas ----------
def ob_de(nome, V, F, mat, ang=35, liso=True):
    me = bpy.data.meshes.new(nome); me.from_pydata((np.asarray(V, float) * E).tolist(), [], [tuple(int(k) for k in f) for f in F]); me.validate(); me.update()
    ob = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(ob)
    bm = _bm(me); import bmesh; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mat: me.materials.append(mat)
    if liso: sombra(ob, ang)
    return ob


def _bm(me):
    import bmesh
    b = bmesh.new(); b.from_mesh(me); return b


def sombra(ob, ang=35):
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons)); ob.data.set_sharp_from_angle(angle=math.radians(ang))


def aplica(ob):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); velho = ob.data; ob.modifiers.clear(); ob.data = me; bpy.data.meshes.remove(velho); return ob


def corta(ob, *ferr, op="DIFFERENCE", ang=30):
    for f in ferr:
        m = ob.modifiers.new("c", "BOOLEAN"); m.object = f; m.operation = op; m.solver = "EXACT"; bpy.context.view_layer.update(); aplica(ob)
        bpy.data.objects.remove(f, do_unlink=True)
    sombra(ob, ang); return ob


def chanfra(ob, r=.12, seg=3, ang=40):
    m = ob.modifiers.new("b", "BEVEL"); m.width = r * E; m.segments = seg; m.limit_method = "ANGLE"; m.angle_limit = math.radians(ang); bpy.context.view_layer.update(); aplica(ob); sombra(ob, 50); return ob


def bloco(d, c, mat, r=.12, seg=3):
    V, F = malha.caixa(c, d); o = ob_de("bloco", V, F, mat, liso=False); return chanfra(o, r, seg) if r else o


def torno(perfil, mat, n=48, eixo="Z", ang=32):
    """Gira [(raio, altura)] em volta do eixo."""
    p = np.array(perfil, float); t = np.linspace(0, 2 * np.pi, n, endpoint=False); V = []
    for r, h in p:
        for a in t: V.append((r * math.cos(a), r * math.sin(a), h))
    V = np.array(V); F = malha.grade(len(p), n)
    F += [tuple(range(n - 1, -1, -1)), tuple((len(p) - 1) * n + k for k in range(n))]
    if eixo == "X": V = V[:, [2, 0, 1]]
    if eixo == "Y": V = V[:, [1, 2, 0]]
    return ob_de("torno", V, F, mat, ang)


def poe(obs, M):
    """Leva a geometria para o lugar dela no óculos (M em mm) e zera a transformação do objeto."""
    Q = Matrix.Translation(M.translation * E) @ M.to_3x3().to_4x4()
    for o in obs: o.data.transform(Q); o.data.update()
    return obs


# ---------- texturas ----------
def _fonte(t, mono=False):
    for f in (("consolab.ttf", "consola.ttf") if mono else ("bahnschrift.ttf", "arialbd.ttf", "arial.ttf")):
        try: return ImageFont.truetype(f, t)
        except OSError: pass
    return ImageFont.load_default()


def _tex_placa(w=2600, h=780):
    r = np.random.default_rng(7); K = 4
    cor = Image.new("RGB", (w, h), "#0c302f"); met = Image.new("L", (w, h), 0); d, m = ImageDraw.Draw(cor), ImageDraw.Draw(met)
    trilha, ouro = "#15504b", "#d8a850"
    for y in range(30, h, 26):       # barramentos com quebras a 45 graus
        x = int(r.integers(0, 260)); yy = y
        while x < w:
            L = int(r.integers(120, 620)); d.line((x, yy, x + L, yy), trilha, 7); x += L; s = int(r.choice([-1, 1])) * 26
            if r.random() < .55: d.line((x, yy, x + 26, yy + s), trilha, 7); x += 26; yy += s
            if r.random() < .4: x += int(r.integers(30, 120))
    for _ in range(170):             # vias
        x, y = int(r.integers(10, w)), int(r.integers(10, h)); d.ellipse((x - 8, y - 8, x + 8, y + 8), ouro); d.ellipse((x - 3, y - 3, x + 3, y + 3), "#071a1a"); m.ellipse((x - 8, y - 8, x + 8, y + 8), 255)
    for x in range(60, 640, 46):     # contatos dourados na borda
        d.rounded_rectangle((x, h - 96, x + 28, h - 14), 5, ouro); m.rounded_rectangle((x, h - 96, x + 28, h - 14), 5, 255)
    d.text((w - 560, h - 96), "VEKTORLENS  VL-01", "#dfe9e6", _fonte(48, True)); d.text((w - 560, 26), "R12 C04  +3V3  GND", "#bccac6", _fonte(34, True))
    for a, b in (((900, 60), (1520, 720)), ((1720, 120), (2080, 470))): d.rectangle((*a, *b), outline="#dfe9e6", width=5)
    c, mm = f"{TEX}/placa.png", f"{TEX}/placa-m.png"; cor.save(c); met.save(mm); return c, mm


def _tex_texto(nome, linhas, w, h, fundo="#101213", tinta="#8f979a", marca=False):
    im = Image.new("RGB", (w, h), fundo); d = ImageDraw.Draw(im); y = h * .5 - sum(t for _, t in linhas) * .62
    for tx, t in linhas: d.text((w / 2, y), tx, tinta, _fonte(t, True), anchor="ma"); y += t * 1.24
    if marca: d.ellipse((w * .06, h * .07, w * .06 + h * .1, h * .17), "#33393b")
    p = f"{TEX}/{nome}.png"; im.save(p); return p


def _tex_gravacao(lado, w=5360, h=720):
    """Impressão clara na face de dentro da haste: a marca de um lado, as medidas do outro."""
    im = Image.new("RGB", (w, h), "#0d0e0f"); d = ImageDraw.Draw(im); y = h * .47; t = "#c4cac9"
    md = modelos.POR_SLUG["eixo"]
    if lado < 0: d.text((w * .20, y), "VEKTORLENS", t, _fonte(190), anchor="lm"); d.text((w * .47, y), "EIXO  VL-01", "#8f9796", _fonte(150), anchor="lm")
    else: d.text((w * .34, y), f"{md['A']:.0f} □ {md['DBL']:.0f}   {md['haste']:.0f}", t, _fonte(170), anchor="lm"); d.text((w * .60, y), "Coleção 01", "#8f9796", _fonte(150), anchor="lm")
    if lado > 0: im = im.transpose(Image.FLIP_LEFT_RIGHT)      # a textura corre da dobradiça para a ponta; do lado direito a leitura é ao contrário
    p = f"{TEX}/gravacao{lado}.png"; im.save(p); return p


def mat_img(nome, img, rug=.4, metal=None, inv=False, coat=0.0):
    """Imagem projetada na face voltada para dentro do óculos (eixo X local), pelas coordenadas da própria peça."""
    m, t, b = princ(nome, "#888888", rug, 0, Coat_Weight=coat, Coat_Roughness=.12)
    at = t.nodes.new("ShaderNodeAttribute"); at.attribute_name = "uvw"
    for arq, soq in ((img, "Base Color"), (metal, "Metallic")):
        if not arq: continue
        i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(arq, check_existing=True); i.interpolation = "Cubic"; i.extension = "EXTEND"
        if soq == "Metallic": i.image.colorspace_settings.name = "Non-Color"
        t.links.new(at.outputs["Vector"], i.inputs[0]); t.links.new(i.outputs[0], b.inputs[soq])
    return m


def grava_uvw(ob, d):
    """uv da face larga guardado como atributo, para não se perder quando a peça é posicionada."""
    n = len(ob.data.vertices); c = np.zeros(n * 3); ob.data.vertices.foreach_get("co", c); c = c.reshape(-1, 3) / E
    u = (c - c.min(0)) / np.maximum(c.max(0) - c.min(0), 1e-6); a = ob.data.attributes.new("uvw", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", np.stack([u[:, 1], u[:, 2], u[:, 0] * 0], 1).ravel().astype(np.float32)); return ob


def materiais():
    pr = dict(Coat_Weight=.6, Coat_Roughness=.03, IOR=1.5)
    M = dict(
        armacao=cena.armacao("preto"), lente=cena.lente_mat("transparente", 3.8, 1.5), metal=cena.metal("aco"), marca=cena.metal("aco", "marca"),
        tampa=princ("tampa", "#0d0e0f", .24, Coat_Weight=.35, Coat_Roughness=.08, IOR=1.5)[0],
        parafuso=princ("parafuso", "#d3d6d8", .16, 1.0)[0], fosco=princ("fosco", "#16181a", .5)[0], corte=princ("corte", "#08090a", .7, Specular_IOR_Level=.15)[0], epoxi=princ("epoxi", "#0f1112", .42)[0],
        ouro=princ("ouro", "#e0b060", .2, 1.0)[0], cobre=princ("cobre", "#d98a55", .24, 1.0)[0], estanho=princ("estanho", "#c9cccd", .28, 1.0)[0],
        ceramica=princ("ceramica", "#b79a78", .4)[0], ceramica2=princ("ceramica2", "#5d534b", .45)[0], blindagem=princ("blindagem", "#b9bcbb", .3, 1.0)[0],
        kapton=princ("kapton", "#c5761c", .16, Transmission_Weight=.35, Coat_Weight=.5, Coat_Roughness=.05)[0],
        vermelho=princ("vermelho", "#b3201c", .35)[0], preto=princ("preto", "#0c0d0e", .35)[0], silicone=princ("silicone", "#23282a", .6)[0])
    next(n for n in M["lente"].node_tree.nodes if n.type == "BSDF_GLOSSY").inputs["Roughness"].default_value = .07     # reflexo macio, sem serrilhado
    # borda da lente: vidro fosco, deixa passar metade da luz
    m, t, o = novo("borda-lente"); a = t.nodes.new("ShaderNodeBsdfTransparent"); b = t.nodes.new("ShaderNodeBsdfPrincipled"); x = t.nodes.new("ShaderNodeMixShader"); x.inputs[0].default_value = .5
    b.inputs["Base Color"].default_value = hexa("#a9c9c2"); b.inputs["Roughness"].default_value = .38; a.inputs[0].default_value = hexa("#dcebe6")
    t.links.new(a.outputs[0], x.inputs[1]); t.links.new(b.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0]); M["borda"] = m
    # bolsa de alumínio da bateria: amassados leves
    m, t, b = princ("bolsa", "#c3c8ca", .26, 1.0); n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5; n.inputs["Detail"].default_value = 3
    bp = t.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .22; bp.inputs["Distance"].default_value = .02; t.links.new(n.outputs[0], bp.inputs["Height"]); t.links.new(bp.outputs[0], b.inputs["Normal"]); M["bolsa"] = m
    c, mm = _tex_placa(); M["placa"] = mat_img("placa", c, .32, mm, coat=.5)
    M["chip"] = mat_img("chip", _tex_texto("chip", [("VEKTOR", 74), ("VL1 A24", 58), ("2608 BR", 50)], 512, 512, marca=True), .42)
    M["chip2"] = mat_img("chip2", _tex_texto("chip2", [("AUD 7", 90), ("24b", 70)], 400, 400, marca=True), .42)
    for l in (-1, 1): M[f"tampa{l}"] = mat_img(f"tampa{l}", _tex_gravacao(l), .24, coat=.35)
    M["rotulo"] = mat_img("rotulo", _tex_texto("rotulo", [("VEKTORLENS  Li-ion", 58), ("3,87 V   160 mAh   0,62 Wh", 44)], 1300, 300, "#eef0ee", "#1a2022"), .5)
    # tela do alto-falante: furinhos
    m, t, b = princ("grade", "#8d9395", .3, 1.0); co = t.nodes.new("ShaderNodeAttribute"); co.attribute_name = "uvw"; mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (13, 6.5, 1)
    v = t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Randomness"].default_value = 0; r = t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .30; r.color_ramp.elements[1].position = .36
    r.color_ramp.elements[0].color = hexa("#050606"); r.color_ramp.elements[1].color = hexa("#a5abad")
    t.links.new(co.outputs["Vector"], mp.inputs[0]); t.links.new(mp.outputs[0], v.inputs["Vector"]); t.links.new(v.outputs["Distance"], r.inputs[0]); t.links.new(r.outputs[0], b.inputs["Base Color"]); M["grade"] = m
    return M


# ---------- peças pequenas ----------
def parafuso(M, r, L, cab, hcab, fenda="torx"):
    """Parafuso em pé: ponta em z=0, cabeça para cima. Rosca em anéis."""
    p = [(r * .35, 0), (r * .8, r * .6)]; z = r * .6; passo = max(.22, r * .42)
    while z + passo < L: p += [(r, z + passo * .5), (r * .8, z + passo)]; z += passo
    p += [(r * .8, L), (cab * .62, L), (cab, L + hcab * .45), (cab, L + hcab * .85), (cab * .93, L + hcab)]
    c = torno(p, M["parafuso"], 40, ang=28); zc = L + hcab
    if fenda == "torx":
        f = [bloco((cab * 1.15, cab * .3, hcab * 1.1), (0, 0, zc), None, 0) for _ in range(3)]
        for k, x in enumerate(f): x.data.transform(Matrix.Rotation(math.radians(60 * k), 4, "Z"))
    else: f = [bloco((cab * 2.6, cab * .34, hcab * .95), (0, 0, zc), None, 0)]
    return [corta(c, *f, ang=28)]


def placa(M, L=25.0, H=7.4):
    """Placa principal. X local aponta para fora dela, Y é o comprimento, Z a altura."""
    o = [grava_uvw(bloco((.7, L, H), (0, 0, 0), M["placa"], .06, 1), 0)]; t = .35
    def chip(d, y, z, mat): x = bloco((d[0], d[1], d[2]), (t + .08 + d[0] / 2, y, z), M[mat], .08, 2); return grava_uvw(x, 0) if mat in ("chip", "chip2") else x
    o += [chip((.95, 5.0, 5.0), -1.4, .3, "chip"), chip((.8, 2.9, 2.9), 5.6, 1.4, "chip2"), chip((1.15, 4.6, 3.6), -8.6, 1.2, "blindagem"), chip((.5, 1.9, 1.2), 5.6, -1.4, "epoxi"), chip((.6, 1.7, 1.7), 9.6, 1.6, "ceramica2")]
    for k in range(7):               # bolinhas de solda do chip principal
        for a in (-1, 1): o.append(bloco((.16, .34, .34), (t + .06, -1.4 + (k - 3) * .68, .3 + a * 2.6), M["estanho"], 0))
    r = np.random.default_rng(3); vagas = [(-11.2, -1.6), (-10.0, -1.6), (-8.8, -1.6), (-7.6, -1.6), (-6.4, -1.6), (-5.0, 2.6), (-5.0, 1.4), (-5.0, .2), (2.3, 2.7), (2.3, 1.7), (2.3, .7), (2.3, -.3), (3.4, -2.5), (4.6, -2.5), (5.8, -2.5), (7.0, -2.5), (8.2, -.4), (8.2, -1.6), (9.4, -.6), (10.6, -.6), (10.6, -1.8), (9.4, -1.8), (7.9, 2.7), (11.2, 2.7)]
    for y, z in vagas:               # resistores e capacitores
        g = 1 if r.random() < .5 else .8; o.append(bloco((.42 * g, .52, .5), (t + .21, y, z), M["ceramica" if r.random() < .6 else "ceramica2"], .04, 1))
        for a in (-1, 1): o.append(bloco((.45 * g, .2, .53), (t + .22, y + a * .34, z), M["estanho"], .04, 1))
    o.append(bloco((.9, 3.4, 1.2), (t + .45, 10.2, -3.0), M["fosco"], .06, 1))
    for k in range(6): o.append(bloco((.3, .22, .5), (t + .3, 9.0 + k * .48, -2.2), M["ouro"], 0))
    return o


def bateria(M, L=23.0, H=5.8, e=2.2):
    o = [bloco((e, L, H), (0, 0, 0), M["bolsa"], .55, 4), grava_uvw(bloco((.06, L * .56, H * .62), (e / 2 + .01, 1.2, 0), M["rotulo"], 0), 0),
         bloco((e + .08, 2.6, H + .08), (0, -L / 2 + 1.5, 0), M["kapton"], .5, 3), bloco((e + .06, 1.3, H + .06), (0, L / 2 - .9, 0), M["fosco"], .5, 3)]
    for a, mt in ((-1, "vermelho"), (1, "preto")):
        P = malha.bez((.2, -L / 2 + .3, a * .8), (.4, -L / 2 - 1.8, a * .9), (.5, -L / 2 - 1.4, a * 1.6), (.3, -L / 2 - 3.2, a * 1.4), 18); V, F = malha.tubo(P, .3, 10); o.append(ob_de("fio", V, F, M[mt]))
    return o


def falante(M, L=8.4, H=4.2, e=2.2):
    corpo = bloco((e, L, H), (0, 0, 0), M["fosco"], 1.0, 6); aro = bloco((.35, L * .93, H * .9), (e / 2, 0, 0), M["blindagem"], .15, 3)
    tela = grava_uvw(bloco((.3, L * .8, H * .72), (e / 2 + .12, 0, 0), M["grade"], .1, 2), 0)
    return [corpo, aro, tela] + [bloco((.3, .7, .9), (-e / 2 - .05, a * 1.6, 0), M["ouro"], .08, 1) for a in (-1, 1)]


def microfone(M):
    c = bloco((1.0, 2.6, 1.8), (0, 0, 0), M["ouro"], .16, 3); f = torno([(.28, -.2), (.28, .3)], None, 20, "X"); f.data.transform(Matrix.Translation((.5 * E, .5 * E, 0))); return [corta(c, f), bloco((.18, 3.0, 2.1), (-.55, 0, 0), M["placa"], 0)]


def borda_lapidada(ob, mat, r=.22):
    """Chanfra o contorno da lente e deixa a borda acetinada, como sai da facetadora. Lisa, ela só pega reflexos picados."""
    ob.data.materials.append(mat); lado = [abs(p.normal.y) < .5 for p in ob.data.polygons]
    for p, b in zip(ob.data.polygons, lado): p.material_index = int(b)
    m = ob.modifiers.new("b", "BEVEL"); m.width = r * E; m.segments = 3; m.limit_method = "ANGLE"; m.angle_limit = math.radians(50); m.material = 1; bpy.context.view_layer.update(); aplica(ob); sombra(ob, 40); return ob


# ---------- armação dividida ----------
def _trecho(pf, a, b):
    s, P, eu, ev, Es, H = pf; t = np.unique(np.r_[a, s[(s > a + .05) & (s < b - .05)], b]); I = lambda X: np.stack([np.interp(t, s, X[:, k]) for k in range(3)], 1)
    return t, I(P), I(eu), I(ev), np.interp(t, s, Es), np.interp(t, s, H)


def _ferramenta(pf, a, b, margem, prof, sobra=1.2):
    """Volume que acompanha a haste: entra pela face de dentro até a profundidade dada, com cantos redondos."""
    t, P, eu, ev, Es, H = _trecho(pf, a, b); R = 2.0; fina = np.r_[np.linspace(a, a + R, 9)[:-1], t[(t > a + R) & (t < b - R)], np.linspace(b - R, b, 9)[1:]]
    I = lambda X: np.stack([np.interp(fina, t, X[:, k]) for k in range(3)], 1); P, eu, ev = I(P), I(eu), I(ev); Es, H = np.interp(fina, t, Es), np.interp(fina, t, H); d = np.minimum(fina - a, b - fina)
    recuo = R - np.sqrt(np.clip(R * R - np.clip(R - d, 0, R) ** 2, 0, None)); alt = H / 2 - margem - recuo; pr = prof(Es) if callable(prof) else np.full_like(Es, prof)
    ini, fim = -Es / 2 - sobra, -Es / 2 + pr; C = P + eu * ((ini + fim) / 2)[:, None]; return malha.varre(C, eu, ev, (fim - ini) / 2, alt, 9, 28)


def base(pf, s, u=0.0, z=0.0):
    """Referencial local da haste: X para dentro do óculos, Z para cima."""
    S, P, eu, ev, Es, H = pf; i = lambda X: np.array([np.interp(s, S, X[:, k]) for k in range(3)]); p, fora = i(P), i(eu)
    T = i(P); T = np.array([np.interp(s + .5, S, P[:, k]) - np.interp(s - .5, S, P[:, k]) for k in range(3)]); T /= np.linalg.norm(T)
    Z = np.array([0, 0, 1.0]); X = -fora; X = X - T * (X @ T); X /= np.linalg.norm(X); Y = np.cross(Z, X); p = p + fora * u + Z * z
    return Matrix(((X[0], Y[0], Z[0], p[0]), (X[1], Y[1], Z[1], p[1]), (X[2], Y[2], Z[2], p[2]), (0, 0, 0, 1)))


def topo_fosco(ob, mat, pf):
    """O corte onde a ponteira encaixa é usinado, não polido."""
    B = base(pf, CORTE); c, eixo = B.translation * E, B.col[1].xyz; ob.data.materials.append(mat)
    for p in ob.data.polygons:
        if abs(p.normal.dot(eixo)) > .8 and abs((p.center - c).dot(eixo)) < .06: p.material_index = len(ob.data.materials) - 1


def sem_lente(luzes):
    """Tira das lentes o reflexo destas luzes: as faixas estreitas viram manchas picadas no vidro."""
    c = bpy.data.collections.new("sem-lente")
    for o in bpy.data.objects:
        if o.name.startswith("lente"): c.objects.link(o)
    for x in c.collection_objects: x.light_linking.link_state = "EXCLUDE"
    for l in luzes: l.light_linking.receiver_collection = c


def pecas_eixo(passo=.28):
    md = modelos.POR_SLUG["eixo"]; M = materiais(); cx, W2 = malha.medidas(md); ze = md["ponta"][0]; out = []
    def peca(nome, obs, lado=0, sub=False, eixo=None):
        c = np.vstack([np.array([v.co for v in o.data.vertices]) for o in obs]); c = (c.min(0) + c.max(0)) / 2
        out.append(dict(nome=nome, lado=lado, sub=sub, obs=obs, centro=Vector(c), eixo=eixo)); return out[-1]
    V, F, N_ = malha.frente_sdf(md, passo); fr = ob_de("frente", V, F, M["armacao"], 50)
    if N_ is not None and len(N_) == len(fr.data.vertices): fr.data.polygons.foreach_set("use_smooth", [True] * len(fr.data.polygons)); fr.data.normals_split_custom_set_from_vertices(np.asarray(N_).tolist())
    peca("frente", [fr])
    for lado in (-1, 1):
        V, F = malha.lente(md, lado, seg=320); peca("lente", [borda_lapidada(ob_de("lente", V, F, M["lente"], 50), M["borda"])], lado)
        pf = malha.haste_perfil(md, lado, 220); s, P, eu, ev, Es, H = pf; yb = P[0, 1]; n = 40
        inteira = lambda a, b, mat: ob_de("haste", *malha.varre(*(lambda t, p, u, v, e, h: (p, u, v, e / 2, h / 2))(*_trecho(pf, a, b)), 4.2, n), mat, 50)
        # corpo da haste: rebaixo da tampa, bolso da eletrônica e furos dos parafusos
        corpo = inteira(0, CORTE, M["armacao"]); fer = lambda *a, **k: ob_de("f", *_ferramenta(pf, *a, **k), None)
        fundo = lambda e: e - .85
        furo = lambda sp, r, L: poe([torno([(r, -L), (r, 1.5)], None, 24, "X")], base(pf, sp, -np.interp(sp, s, Es) / 2))[0]
        nucleo = lambda r, a, b: ob_de("n", *malha.varre(*(lambda t, p, u, v, e, h: (p, u, v, r * .62, r))(*_trecho(pf, a, b)), 3, 20), None)
        corta(corpo, fer(S0, S1, 1.1, 1.05), fer(S0 + 3.6, S1 - 3.6, 1.9, fundo), furo(S0 + 2, .55, 3), furo(S1 - 2, .5, 2.6), nucleo(1.5, S1 + 1.5, CORTE + 1)); topo_fosco(corpo, M["corte"], pf)
        peca("haste", [corpo], lado, True)
        pont = inteira(CORTE, s[-1], M["armacao"]); corta(pont, nucleo(1.5, CORTE - 1, CORTE + 11)); topo_fosco(pont, M["corte"], pf); peca("ponteira", [pont], lado, True)
        alma = ob_de("alma", *malha.varre(*(lambda t, p, u, v, e, h: (p, u, v, .85, 1.4))(*_trecho(pf, S1 + 1.8, CORTE + 10.5)), 3, 20), M["metal"]); peca("alma", [alma], lado, True)
        # tampa: a própria face de dentro da haste, recortada com uma folga fina
        tp = inteira(0, CORTE, M["tampa"]); corta(tp, fer(S0 + .07, S1 - .07, 1.17, 1.0), op="INTERSECT")
        rasgos = [poe([bloco((3, .55, 2.6), (0, (k - 2) * 1.15, 0), None, .2, 2)], base(pf, 71.5, -np.interp(71.5, s, Es) / 2))[0] for k in range(5)]
        esc = lambda sp: poe([torno([(.5, -2), (.5, -.62), (1.0, -.5), (1.0, 1)], None, 28, "X")], base(pf, sp, -np.interp(sp, s, Es) / 2))[0]
        corta(tp, *rasgos, esc(S0 + 2), esc(S1 - 2)); tp.data.materials.clear(); tp.data.materials.append(M[f"tampa{lado}"]); grava_uvw(tp, 0); peca("tampa", [tp], lado, True)
        for sp in (S0 + 2, S1 - 2):
            q = parafuso(M, .45, 2.0, .9, .5)
            for o in q: o.data.transform(Matrix.Translation((0, 0, -2.5 * E))); o.data.transform(Matrix.Rotation(math.radians(90), 4, "Y"))
            B = base(pf, sp, -np.interp(sp, s, Es) / 2); poe(q, B); peca("parafuso da tampa", q, lado, True, eixo=(B.col[0].xyz.copy(), B.translation * E))
        # eletrônica
        dentro = lambda sp, folga: np.interp(sp, s, Es) / 2 - .85 - folga
        t, p, u, v, e_, h_ = _trecho(pf, S0 + 4, S1 - 4); lado_u = e_ / 2 - .85 - .16; onda = np.sin((t - S0) * .42) * .05
        fx = ob_de("fita", *malha.varre(p + u * (lado_u + onda)[:, None] - v * (h_ / 2 - 3.6)[:, None], u, v, .09, 1.25, 9, 24), M["kapton"]); tr = []
        for k in range(5): tr.append(ob_de("trilha", *malha.varre(p + u * (lado_u + onda - .1)[:, None] + v * (-(h_ / 2 - 3.6) + (k - 2) * .42)[:, None], u, v, .02, .12, 9, 8), M["cobre"]))
        peca("cabo", [fx] + tr, lado, True)
        peca("placa", poe(placa(M), base(pf, 30.2, dentro(30.2, .75), .0)), lado, True)
        peca("bateria", poe(bateria(M), base(pf, 55.6, dentro(55.6, 1.45), 0) @ (Matrix.Rotation(math.pi, 4, "X") if lado > 0 else Matrix.Identity(4))), lado, True)
        peca("alto-falante", poe(falante(M), base(pf, 71.5, dentro(71.5, 1.3), 0)), lado, True)
        for sp, z in ((19.4, -2.6), (19.4, 2.6)): peca("microfone", poe(microfone(M), base(pf, sp, dentro(sp, 2.0), z) @ Matrix.Diagonal((1, .8, .8, 1))), lado, True)
        # dobradiça de cinco anéis, pino com fenda e rebites
        xh, yh = (W2 - 7.0) * lado, yb - .2; anel = lambda z0, z1: poe([torno([(.72, z0), (1.22, z0), (1.36, z0 + .14), (1.36, z1 - .14), (1.22, z1), (.72, z1)], M["metal"], 40)], Matrix.Translation((xh, yh, ze)))[0]
        A = [anel(-4.0, -2.46), anel(-.76, .76), anel(2.46, 4.0), bloco((3.6, 1.0, 8.2), (xh + 1.6 * lado, yh - 1.75, ze), M["metal"], .18, 3)]
        A += [bloco((1.7, 1.6, 1.44), (xh + .45 * lado, yh - .95, ze + z), M["metal"], .12, 2) for z in (-3.23, 0, 3.23)]; peca("dobradiça", A, lado)
        Bh = [anel(-2.4, -.82), anel(.82, 2.4), bloco((1.0, 9.6, 5.6), ((W2 - 6.15) * lado, yb + 5.0, ze), M["metal"], .2, 3)] + [bloco((1.5, 2.2, 1.5), (xh + .5 * lado, yh + 1.1, ze + z), M["metal"], .12, 2) for z in (-1.61, 1.61)]
        for y in (3.4, 7.6): x = torno([(.75, 0), (.75, .16), (.6, .3), (.1, .34)], M["parafuso"], 28, "X"); x.data.transform(Matrix.Diagonal((-lado, 1, 1, 1))); poe([x], Matrix.Translation(((W2 - 6.62) * lado, yb + y, ze))); Bh.append(x)
        peca("dobradiça", Bh, lado, True)
        pino = parafuso(M, .68, 7.9, 1.3, .8, "fenda"); poe(pino, Matrix.Translation((xh, yh, ze - 3.95))); peca("pino", pino, lado, eixo=(Vector((0, 0, 1)), Vector((xh * E, yh * E, ze * E))))
        yf = -md["espessura"] + (W2 - 5) ** 2 / (2 * malha.RAIO); V, F = malha.caixa(((W2 - 5.2) * lado, yf, ze + .2), (.75, .34, 4.2), -28 * lado); peca("marca", [ob_de("marca", V, F, M["marca"], liso=False)], lado)
    return out
