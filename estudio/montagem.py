"""Abertura do site: o Eixo se monta peça por peça e termina na pose do quadro central da hero.
Uso: python montagem.py <saida> [--formato larga|alta] [--larg 1600] [--fps 60] [--am 64] [--quadros 0,30,60 | --de 0 --ate 299]
Grava q-0000.png... com fundo transparente. A câmera é a mesma da hero, com o quadro mais alto."""
import argparse, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Matrix, Vector
import cena, interior, malha, modelos
from cena import luz, camera

DUR = 5.4                 # segundos da coreografia, até a pose final
RITMO = 1.2               # o filme passa a coreografia nesta velocidade (o mesmo valor está em frontend/src/components/inicio/Hero.tsx)
# formato: (largura do quadro em relação ao da hero, altura sobre largura, pixels de largura). O centro é sempre o da hero.
FORMATOS = {"larga": (1.05, .77, 1920), "alta": (.44, 2.24, 864)}
ABRE = {"alta": (.7867, 3.4, 4.9)}   # no celular a lente abre no fim, até esta largura, para a armação terminar inteira na tela: 103.84vw do filme / 132vw da hero (globals.css)
E = .1


# ---------- tempo ----------
def lim(x): return min(1.0, max(0.0, x))
def trecho(t, a, b): return lim((t - a) / (b - a))
def suave(x): return x * x * x * (x * (x * 6 - 15) + 10)
def chega(x): return 1 - (1 - x) ** 4
def viaja(x):             # arranque macio e pouso longo
    return suave(x ** .82) * .55 + chega(suave(x)) * .45
def mistura(a, b, k): return a + (b - a) * k
def chave(t, *ks):        # (tempo, valor)... com passagem macia entre os pontos (Hermite monótona)
    T = [k[0] for k in ks]; V = [k[1] for k in ks]
    if t <= T[0]: return V[0]
    if t >= T[-1]: return V[-1]
    d = [(V[i + 1] - V[i]) / (T[i + 1] - T[i]) for i in range(len(T) - 1)]
    m = [0.0] + [0.0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, len(d))] + [0.0]
    i = max(k for k in range(len(T) - 1) if T[k] <= t); h = T[i + 1] - T[i]; x = (t - T[i]) / h
    return (2 * x ** 3 - 3 * x ** 2 + 1) * V[i] + (x ** 3 - 2 * x ** 2 + x) * h * m[i] + (-2 * x ** 3 + 3 * x ** 2) * V[i + 1] + (x ** 3 - x ** 2) * h * m[i + 1]
def batida(t, t0, amp, f=30, q=11): # recuo curto quando uma peça encosta
    x = t - t0; return 0.0 if x <= 0 else amp * math.exp(-q * x) * math.sin(f * x)

Rz = lambda g: Matrix.Rotation(math.radians(g), 4, "Z"); Rx = lambda g: Matrix.Rotation(math.radians(g), 4, "X"); T_ = lambda *v: Matrix.Translation(v)
def em(c, R): return Matrix.Translation(c) @ R @ Matrix.Translation(-c)


# ---------- roteiro ----------
ATRASO = {-1: 0.0, 1: .62}    # a segunda haste se fecha quando a câmera já recuou
# peça da haste: (sai para dentro, ao longo da haste, início, fim, giro solto em graus)
HASTE = {"cabo": (1.5, .2, .62, 1.26, 5), "placa": (3.2, -.4, .80, 1.50, 9), "bateria": (3.2, .4, 1.00, 1.68, 9), "alto-falante": (3.2, 1.2, 1.18, 1.82, 16),
         "alma": (0, 1.9, .90, 1.50, 0), "ponteira": (0, 3.6, 1.06, 1.88, 0), "tampa": (5.6, .2, 1.66, 2.34, 6)}
DOCA = {-1: (2.86, 3.62), 1: (3.08, 3.86)}; FIM = {-1: 4.92, 1: 5.08}; DOBRA = {-1: 60.0, 1: 80.0}   # ângulo com que cada haste encosta: a primeira já vem abrindo e deixa espaço para a outra
ESPERA = {-1: Vector((-1.6, 4.4, 3.8)), 1: Vector((1.6, -2.0, -4.1))}   # onde cada haste espera, dobrada
G = (1.56, 2.86, 1.95, 3.35)   # recuo da câmera (início, fim) e descida do olhar para a frente (início, fim)
PERTO = {-1: 1.3, 1: -.6}      # no close a haste fica longe da frente, que só aparece quando a câmera recua


class Montagem:
    def __init__(self, passo=.28, alta=False):
        self.alta = alta
        self.ps = interior.pecas_eixo(passo); md = modelos.POR_SLUG["eixo"]; _, W2 = malha.medidas(md); self.ze = md["ponta"][0] * E
        self.reflexo = next(n for n in bpy.data.materials["lente"].node_tree.nodes if n.type == "MATH"); self.eixo = {}
        for p in self.ps:
            if p["nome"] == "pino": self.eixo[p["lado"]] = p["eixo"][1].copy()
        self.eletronica = next(p["centro"] for p in self.ps if p["nome"] == "bateria" and p["lado"] < 0) + Vector((1.6, 0, 0))
        for p in self.ps:
            if p["nome"] == "lente":
                for o in p["obs"]: o.visible_glossy = False     # sem o reflexo verde da lente dentro do acetato
        r = np.random.default_rng(11); cont = {}
        for p in self.ps:
            k = (p["nome"], p["lado"], p["sub"]); p["i"] = cont.get(k, 0); cont[k] = p["i"] + 1; v = Vector(r.normal(size=3)); v.normalize(); p["solto"] = v

    def raiz(self, t):
        """Gira e aproxima o conjunto. A câmera nunca se mexe, para a última pose cair exata sobre a hero."""
        yaw = chave(t, (0, -36), (1.7, -24), (3.4, -24), (4.1, -20), (DUR, 0)); pitch = chave(t, (0, 31), (1.7, 25), (3.4, 23), (4.1, 18), (DUR, -5))
        g = suave(trecho(t, G[0], G[1])); anda = suave(trecho(t, G[2], G[3])); a, b, c = (1.0, 1.16, .52) if self.alta else (1.96, 2.24, .78)     # começa em close na eletrônica e recua até caber tudo
        esc = mistura(chave(t, (0, a), (2.4, b)), c, g); esc = mistura(esc, 1.0, suave(trecho(t, 3.4 if self.alta else 3.0, 4.9 if self.alta else 4.7)))
        foco = Vector((-3.0, 3.0, self.ze + self.espera(-1).z + PERTO[-1])) * (1 - anda)       # ponto que fica no centro da tela: a eletrônica da haste de cima, depois a frente
        fim = suave(trecho(t, 3.3, DUR)); R = Rx(pitch) @ Rz(yaw) @ Matrix.Scale(esc, 4); alvo = R @ foco
        return T_(-alvo.x, 1, -alvo.z + .2 * (1 - g)) @ T_(0, 0, .1 * (1 - fim) * g) @ R @ T_(0, -1, 0)

    def espera(self, lado):
        e = ESPERA[lado].copy()
        if self.alta: e.z *= 1.75; e.x *= .4
        return e

    def haste(self, lado, t):
        a, b = DOCA[lado]; meio = mistura(a, b, .5); ex = 1 + 1.1 * (1 - chega(trecho(t, 0, 1.15))); perto = 1 - suave(trecho(t, 1.7, 3.0)); e = self.espera(lado)
        q = 1 - viaja(trecho(t, a, mistura(a, b, .86))); z = e.z + PERTO[lado] * perto
        # passa por trás da frente e só então avança: os anéis da dobradiça se intercalam
        y = chave(t, (a, e.y), (meio, 1.9), (b, 0)); y += e.y * (ex - 1)
        ang = chave(t, (a, 86.0), (b, DOBRA[lado]), (FIM[lado], 0)) + batida(t, FIM[lado] - .12, .8, 24, 9)
        return Matrix.Translation(Vector((e.x * ex * q, y, z * ex * q))) @ em(self.eixo[lado], Rz(lado * ang))

    def local(self, p, t):
        n, lado, c = p["nome"], p["lado"], p["centro"]; ent = 1 - chega(trecho(t, 0, 1.2)); at = ATRASO.get(lado, 0); dentro = Vector((-lado, 0, 0)); fundo = Vector((0, 1, 0))
        if p["sub"]:
            if n in HASTE:
                s, l, a, b, g = HASTE[n]; x = trecho(t, a + at, b + at); k = viaja(x); q = 1 - k
                # primeiro alinha ao longo da haste, depois entra
                d = dentro * s * q + fundo * l * (1 - viaja(trecho(t, a + at, mistura(a, b, .72) + at)))
                d += (dentro * s * .55 + fundo * l * .9) * ent
                return Matrix.Translation(d) @ em(c, Matrix.Rotation(math.radians(g * q + g * 2.4 * ent), 4, p["solto"]))
            if n == "microfone":
                a, b = 1.30 + at + p["i"] * .08, 1.88 + at + p["i"] * .08; q = 1 - viaja(trecho(t, a, b)); z = 1 if p["i"] else -1
                return Matrix.Translation(dentro * (4.0 * q + 3 * ent) + Vector((0, -.4 * q, z * .55 * q))) @ em(c, Matrix.Rotation(math.radians(50 * q + 120 * ent), 4, p["solto"]))
            if n == "parafuso da tampa":
                a, b = 1.96 + at + p["i"] * .12, 2.72 + at + p["i"] * .12; x = trecho(t, a, b); k = suave(trecho(x, 0, .5)); r = suave(trecho(x, .3, 1)); eixo, pos = p["eixo"]
                sobra = .26; dist = (7.0 - sobra) * (1 - k) + sobra * (1 - r) + 4 * ent
                return Matrix.Translation(eixo * dist) @ em(pos, Matrix.Rotation(-(1 - r) * math.tau * 2.6, 4, eixo)) @ em(c, Matrix.Rotation(math.radians(38 * (1 - k) + 90 * ent), 4, p["solto"]))
            return Matrix.Identity(4)
        if n == "lente":
            a, b = 2.12 + (.14 if lado > 0 else 0), 3.02 + (.14 if lado > 0 else 0); q = 1 - viaja(trecho(t, a, b))
            return Matrix.Translation(Vector((lado * .9 * q, -5.4 * q - 5 * ent, -.2 * q))) @ em(c, Matrix.Rotation(math.radians(lado * (-16 * q - 34 * ent)), 4, "Z") @ Matrix.Rotation(math.radians(9 * q), 4, "X"))
        if n == "marca":
            q = 1 - viaja(trecho(t, 2.66 + (.1 if lado > 0 else 0), 3.3)); return Matrix.Translation(Vector((lado * .5 * q, -3.2 * q - 4 * ent, .2 * q))) @ em(c, Matrix.Rotation(math.radians(110 * q + 90 * ent), 4, "Y"))
        if n == "dobradiça":
            q = 1 - viaja(trecho(t, 2.0 + at * .3, 2.8 + at * .3)); return Matrix.Translation(Vector((0, 1.9 * q + 3 * ent, .1 * q))) @ em(c, Matrix.Rotation(math.radians(12 * q + 60 * ent), 4, p["solto"]))
        if n == "pino":
            a = DOCA[lado][1] - .22; x = trecho(t, a, a + .74); k = suave(trecho(x, 0, .52)); r = suave(trecho(x, .34, 1)); eixo, pos = p["eixo"]; sobra = .36
            alto = mistura(2.9, 2.1, 1 - suave(trecho(t, 1.6, 2.6))) + 5 * ent; return Matrix.Translation(eixo * (alto * (1 - k) + sobra * (1 - r) * k)) @ em(pos, Matrix.Rotation(-(1 - r) * math.tau * 2.2, 4, "Z")) @ em(c, Matrix.Rotation(math.radians(30 * (1 - k) + 80 * ent), 4, p["solto"]))
        if n == "frente":
            y = batida(t, 2.92, .05) + batida(t, 3.06, .05); return T_(0, y, 0)
        return Matrix.Identity(4)

    def pose(self, t):
        R = self.raiz(t); H = {l: R @ self.haste(l, t) for l in (-1, 1)}
        self.foco = mistura((H[-1] @ self.eletronica).y, 1.0, suave(trecho(t, 1.7, 3.0)))   # o foco segue a eletrônica e depois a frente
        for p in self.ps:
            M = (H[p["lado"]] if p["sub"] else R) @ self.local(p, t)
            for o in p["obs"]: o.matrix_world = M


CARTA = 3.1
def cartao(larg, alt, cor=(.90, .97, 1)):
    """Rebatedor em degradê, visto só nos reflexos: é ele que dá volume às faces pretas."""
    m, t, s = cena.novo("cartao"); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*cor, 1); uv = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(uv.outputs["UV"], sp.inputs[0]); f = t.nodes.new("ShaderNodeValue"); saida = f.outputs[0]
    def liga(op, a, b): n = t.nodes.new("ShaderNodeMath"); n.operation = op; t.links.new(a, n.inputs[0]); t.links.new(b, n.inputs[1]) if hasattr(b, "is_output") else setattr(n.inputs[1], "default_value", b); return n.outputs[0]
    for k, (a, b) in ((0, (.5, .5)), (1, (.5, .5))):       # apaga aos poucos até a beirada
        d = liga("ABSOLUTE", liga("SUBTRACT", sp.outputs[k], .5), 0); r = t.nodes.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHERSTEP"; t.links.new(d, r.inputs[0])
        for i, v in ((1, .02), (2, .5), (3, 1.0), (4, 0.0)): r.inputs[i].default_value = v
        saida = liga("MULTIPLY", saida, r.outputs[0])
    t.links.new(saida, e.inputs[1]); soma = t.nodes.new("ShaderNodeAddShader"); t.links.new(e.outputs[0], soma.inputs[0]); t.links.new(t.nodes.new("ShaderNodeBsdfTransparent").outputs[0], soma.inputs[1]); t.links.new(soma.outputs[0], s.inputs[0]); o = cena.plano(larg, m, tamy=alt)
    o.visible_camera = o.visible_diffuse = o.visible_transmission = o.visible_shadow = False
    return dict(ob=o, forca=f.outputs[0])


def palco(larg, am, formato, faz):
    """Mesma luz da hero; durante a montagem entram contraluzes que somem antes da pose final."""
    from fotografar import ceu
    k, prop, _ = FORMATOS[formato]; sc = cena.zera(larg, round(larg * prop / 2) * 2, am, motor_transp=True); ceu(); m = faz()
    luz((-30, -20, 60), (0, 0, 0), 60, 26000, tamy=24)
    faixas = [luz((-85, -30, 10), (0, 0, 0), 10, 15000, tamy=90, cor=(.86, .95, 1)), luz((85, -20, 16), (0, 0, 0), 10, 11000, tamy=90, cor=(1, .93, .82))]
    luz((0, 60, 40), (0, 6, 0), 90, 16000, tamy=20)
    extra = [(luz((-46, 58, 34), (0, 2, 0), 14, 1, tamy=70, cor=(.72, .92, 1)), 52000), (luz((52, 50, 20), (0, 2, 0), 12, 1, tamy=70, cor=(1, .9, .74)), 40000), (luz((-26, -84, 52), (0, 0, 0), 40, 1, tamy=26, cor=(1, .97, .93)), 30000),
             (luz((-42, -92, -18), (0, 0, 1), 30, 1, tamy=30, cor=(1, .98, .95)), 78000),       # clareia as faces viradas para a câmera
             (luz((26, -44, -70), (0, 0, 0), 60, 1, tamy=9, cor=(.86, .95, 1)), 9000),
             (luz((5, -15, -20), (-2, 2, 4), 22, 1, tamy=5, cor=(.8, .93, 1)), 1100)]           # brilho perto do acetato, para a face preta não ficar chapada
    interior.sem_lente(faixas + [o for o, _ in extra])      # nas lentes, só o rebatedor e a luz de cima, que são macios
    carta = cartao(30, 20); extra_carta = carta["forca"]
    cam = camera((0, -110, 4), (0, 0, .2), 178 / k); cam.data.sensor_fit = "HORIZONTAL"; k_quadro = k; cam.data.dof.use_dof = True; fundo = bpy.context.scene.world.node_tree.nodes["Map Range"]
    alto = fundo.inputs[4].default_value; baixo = fundo.inputs[3].default_value; fixas = [(o, o.data.energy) for o in bpy.data.objects if o.type == "LIGHT" and o not in [e[0] for e in extra]]
    def acende(t, m):
        d = cam.data.dof; k = suave(trecho(t, 1.6, 3.3)); d.focus_distance = 110 + m.foco; d.aperture_fstop = mistura(.26, .5, k); d.use_dof = t < 4.4
        m.reflexo.inputs[1].default_value = mistura(.55, 1.5, suave(trecho(t, 3.4, 4.9)))
        g = suave(trecho(t, -.12, .85)); x = g * (1 - suave(trecho(t, 3.6, 4.8)))
        for i, (o, w) in enumerate(extra): o.data.energy = w * (x if i != 3 else g * (1 - suave(trecho(t, 2.55, 3.35))))
        for o, w in fixas: o.data.energy = w * g
        # o rebatedor fica onde as faces planas espelham a câmera: o degradê corre pelo acetato enquanto o conjunto gira
        if formato in ABRE: f, i, j = ABRE[formato]; cam.data.lens = 178 / mistura(k_quadro, f, suave(trecho(t, i, j)))
        n = m.raiz(t).to_3x3() @ Vector((0, -1, 0)); n.normalize(); v = Vector((0, 1, 0)); r = v - 2 * v.dot(n) * n
        o = carta["ob"]; o.location = r * 44; o.rotation_euler = (-r).to_track_quat("Z", "X").to_euler(); o.location += o.rotation_euler.to_matrix() @ Vector((mistura(-11, 10, trecho(t, .2, 4.2)), 4, 0))
        extra_carta.default_value = CARTA * g * (1 - suave(trecho(t, 3.7, 4.8)))
        fundo.inputs[4].default_value = alto * g; fundo.inputs[3].default_value = baixo * g
    acende.montagem = m; return sc, acende


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("saida"); a.add_argument("--formato", default="larga", choices=FORMATOS); a.add_argument("--larg", type=int); a.add_argument("--fps", type=int, default=60); a.add_argument("--am", type=int, default=64)
    a.add_argument("--quadros"); a.add_argument("--de", type=int, default=0); a.add_argument("--ate", type=int); a.add_argument("--passo", type=float, default=.28); o = a.parse_args()
    sys.argv = [sys.argv[0], o.saida]; os.makedirs(o.saida, exist_ok=True); n = round(DUR / RITMO * o.fps)
    qs = [int(q) for q in o.quadros.split(",")] if o.quadros else sorted(range(o.de, (n if o.ate is None else o.ate) + 1), key=lambda q: next(k for k, s in enumerate((32, 16, 8, 4, 2, 1)) if q % s == 0))   # primeiro os quadros espaçados: dá para conferir cedo
    sc, acende = palco(o.larg or FORMATOS[o.formato][2], o.am, o.formato, lambda: Montagem(o.passo, o.formato == "alta")); m = acende.montagem; t0 = time.time(); f = 0
    for q in qs:
        arq = f"{o.saida}/q-{q:04d}.png"
        if os.path.exists(arq): continue
        t = q / o.fps * RITMO; m.pose(t); acende(t, m); cena.salva(arq); f += 1
        if f % 25 == 0 or o.quadros: print(f"{q}/{n} {(time.time() - t0) / f:.2f}s por quadro", flush=True)
