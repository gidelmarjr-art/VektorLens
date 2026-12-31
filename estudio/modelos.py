"""As 15 armações VektorLens, em milímetros.

Cada modelo é descrito como um óptico descreveria: A (largura da lente), B (altura),
DBL (ponte) e o comprimento da haste. O contorno da lente vem de uma função polar.
"""
import numpy as np

N = 720
TH = np.linspace(0, 2 * np.pi, N, endpoint=False)


def superelipse(A, B, n=2.6, n_topo=None, afunila=0.0, inclina=0.0, asa=0.0, queda=0.0, abre=0.0, achata=1.0):
    """Contorno (x>0 = lado da têmpora). afunila: topo mais largo que a base; asa: canto gatinho;
    abre: mais alto na têmpora que no nariz (borboleta); achata: encolhe só a metade de cima (meia-lua)."""
    c, s = np.cos(TH), np.sin(TH)
    nn = np.where(s > 0, n_topo or n, n)
    r = (np.abs(c) ** nn + np.abs(s) ** nn) ** (-1 / nn)
    x, z = r * c, r * s
    z = np.where(z > 0, z * achata, z)
    x2 = x * (1 + afunila * z)
    x2 = x2 + inclina * z
    sobe = np.clip((x + 0.1) / 1.1, 0, 1) ** 1.6 * np.clip((z + 1) / 2, 0, 1)
    z2 = z * (1 + abre * x) + asa * sobe
    # queda: a base escorrega para a têmpora (gota do aviador)
    x2 = x2 + queda * np.clip(-z, 0, 1) ** 1.3
    return _caixa(np.stack([x2, z2], 1), A, B)


def poligono(A, B, normais, dist, p=14):
    """Polígono de cantos suaves: interseção p-norma de semiplanos."""
    acc = np.zeros(N)
    for a, d in zip(np.radians(normais), dist):
        acc += np.clip(np.cos(TH - a) / d, 0, None) ** p
    r = acc ** (-1 / p)
    return _caixa(np.stack([r * np.cos(TH), r * np.sin(TH)], 1), A, B)


def _caixa(P, A, B):
    lo, hi = P.min(0), P.max(0)
    return (P - (lo + hi) / 2) / (hi - lo) * np.array([A, B])


# cores de armação: (nome público, tipo)
CORES = {
    "preto": "Preto polido", "tartaruga": "Tartaruga", "petroleo": "Petróleo translúcido",
    "fume": "Fumê translúcido", "ambar": "Âmbar translúcido", "vinho": "Vinho",
    "oliva": "Oliva", "osso": "Osso",
    "aco": "Aço escovado", "grafite": "Grafite", "ouro": "Ouro pálido",
}

def _fora(m, forma=superelipse, **k):
    """Contorno externo do aro: mesma família da lente, mais quadrado e deslocado para cima/fora."""
    topo, base, nasal, temp = m["aro"]
    C = forma(m["A"] + nasal + temp, m["B"] + topo + base, **k)
    return C + [(temp - nasal) / 2, (topo - base) / 2]


# normais do panto coroa: topo reto, dois cantos lapidados e a base redonda (uma face a cada 8 graus já não se vê)
COROA = [90, 42, 138] + list(range(-184, 5, 8))

# aro = espessura (topo, base, nasal, têmpora) | ponte = (altura, meia-altura, raio da chave)
# ponta = (altura, meia-altura, prolongamento) | haste_h = altura (frente, meio, ponteira)
# plaqueta = (altura, raio vertical), só quando a base do aro foge do nariz
MODELOS = [
    dict(slug="eixo", nome="Eixo", tipo="acetato", A=50, B=38, DBL=20, haste=145,
         lente=lambda: superelipse(50, 38, 3.0, 3.8, afunila=.085),
         fora=dict(n=3.3, n_topo=5.2, afunila=.10),
         aro=(4.2, 2.9, 2.6, 4.0), ponte=(9.6, 3.9, 0), espessura=2.2, ponta=(13.2, 6.0, 7.5),
         haste_h=(13.0, 8.0, 10.0), cores=["preto", "tartaruga", "petroleo"]),
    dict(slug="orbita", nome="Órbita", tipo="acetato", A=46, B=45, DBL=22, haste=145,
         lente=lambda: superelipse(46, 45, 2.03), fora=dict(n=2.06),
         aro=(3.0, 2.8, 2.6, 3.0), ponte=(8.6, 2.5, 2.6), espessura=2.0, ponta=(8.5, 4.2, 8.5),
         haste_h=(9.5, 7.0, 9.0), cores=["tartaruga", "fume", "preto"]),
    dict(slug="prisma", nome="Prisma", tipo="metal", A=51, B=45, DBL=20, haste=145,
         lente=lambda: poligono(51, 45, [90, 30, -30, -90, -150, 150], [1, 1.1, 1.08, 1, 1.08, 1.1], 22),
         ponte=(8.0,), ponta=(9.0,), haste_h=(6.0, 5.0, 8.0), cores=["ouro", "aco", "grafite"]),
    dict(slug="tangente", nome="Tangente", tipo="acetato", A=53, B=38, DBL=17, haste=140,
         lente=lambda: superelipse(53, 38, 2.25, 2.5, afunila=.11, asa=.40),
         fora=dict(n=2.35, n_topo=3.0, afunila=.17, asa=.72),
         aro=(5.6, 2.4, 2.4, 4.6), ponte=(6.4, 3.1, 0), espessura=2.1, ponta=(20.0, 5.2, 7.5),
         haste_h=(11.0, 6.5, 9.0), cores=["vinho", "preto", "tartaruga"]),
    dict(slug="meridiano", nome="Meridiano", tipo="acetato", A=47, B=42, DBL=21, haste=145,
         lente=lambda: superelipse(47, 42, 2.08, 2.7, afunila=.12),
         fora=dict(n=2.12, n_topo=3.0, afunila=.14),
         aro=(3.8, 2.9, 2.6, 3.8), ponte=(10.0, 3.0, 3.0), espessura=2.2, ponta=(13.0, 5.0, 7.5),
         haste_h=(11.0, 7.5, 9.5), cores=["ambar", "tartaruga", "preto"]),
    dict(slug="zenite", nome="Zênite", tipo="metal", A=57, B=49, DBL=15, haste=140,
         lente=lambda: superelipse(57, 49, 2.05, 2.75, afunila=.12, queda=.20, asa=.04),
         ponte=(8.0, 17.5), ponta=(14.0,), haste_h=(5.0, 4.5, 8.0), cores=["aco", "ouro", "grafite"]),
    dict(slug="azimute", nome="Azimute", tipo="misto", A=50, B=40, DBL=21, haste=145,
         lente=lambda: superelipse(50, 40, 2.4, 3.2, afunila=.10),
         fora=dict(n=2.8, n_topo=4.4, afunila=.13),
         aro=(5.4, 2.4, 2.2, 4.4), ponte=(9.0,), espessura=2.4, ponta=(14.0, 5.6, 7.0),
         haste_h=(12.0, 8.0, 9.5), cores=["preto", "tartaruga", "oliva"]),
    dict(slug="apice", nome="Ápice", tipo="acetato", A=56, B=47, DBL=16, haste=140,
         lente=lambda: superelipse(56, 47, 3.2, 4.2, afunila=.06),
         fora=dict(n=4.2, n_topo=6.5, afunila=.065),
         aro=(4.8, 4.0, 3.0, 5.2), ponte=(12.0, 4.6, 0), espessura=2.6, ponta=(15.5, 7.6, 5.0),
         haste_h=(16.0, 9.5, 11.0), cores=["preto", "oliva", "vinho"]),
    dict(slug="nadir", nome="Nadir", tipo="acetato", A=53, B=28, DBL=18, haste=145,
         lente=lambda: superelipse(53, 28, 2.5, 2.9, afunila=.05), fora=dict(n=2.7, n_topo=3.4, afunila=.06),
         aro=(3.4, 2.9, 2.8, 3.8), ponte=(5.2, 2.9, 0), espessura=2.1, ponta=(6.6, 4.8, 7.0),
         haste_h=(10.5, 7.5, 9.0), cores=["osso", "preto", "fume"]),
    dict(slug="foco", nome="Foco", tipo="flutuante", A=54, B=40, DBL=19, haste=145,
         lente=lambda: poligono(54, 40, [90, 48, 0, -48, -90, -132, 180, 132],
                                [1, 1.13, 1.32, 1.13, 1, 1.13, 1.32, 1.13], 34),
         ponte=(4.0,), ponta=(6.0,), haste_h=(5.0, 4.5, 8.0), cores=["aco", "ouro", "grafite"]),
    dict(slug="vertice", nome="Vértice", tipo="acetato", A=48, B=43, DBL=21, haste=145,
         lente=lambda: poligono(48, 43, COROA, [.93, 1.07, 1.07] + [1.0] * 24, 46),
         fora=dict(forma=poligono, normais=COROA, dist=[.95, 1.11, 1.11] + [1.0] * 24, p=60),
         aro=(4.4, 3.2, 2.8, 4.2), ponte=(9.4, 3.0, 0), espessura=2.3, ponta=(12.8, 5.2, 7.5),
         haste_h=(11.5, 7.5, 9.5), cores=["petroleo", "tartaruga", "preto"]),
    dict(slug="paralelo", nome="Paralelo", tipo="metal", A=55, B=45, DBL=17, haste=140,
         lente=lambda: superelipse(55, 45, 3.0, 4.6, afunila=.11, queda=.05),
         ponte=(6.0, 17.6), ponta=(15.0,), haste_h=(5.5, 5.0, 8.0), cores=["grafite", "ouro", "aco"]),
    dict(slug="radiano", nome="Radiano", tipo="metal", A=48, B=47, DBL=22, haste=145,
         lente=lambda: superelipse(48, 47, 2.0),
         ponte=(7.0,), ponta=(8.0,), haste_h=(5.0, 4.5, 8.0), cores=["ouro", "aco", "grafite"]),
    dict(slug="solsticio", nome="Solstício", tipo="acetato", A=55, B=47, DBL=16, haste=140,
         lente=lambda: superelipse(55, 47, 2.35, 2.9, afunila=.05, abre=.17, asa=.05),
         fora=dict(n=2.5, n_topo=3.4, afunila=.06, abre=.17, asa=.12),
         aro=(4.4, 3.4, 2.8, 4.6), ponte=(8.6, 3.6, 0), espessura=2.4, ponta=(15.4, 5.8, 6.5),
         haste_h=(14.0, 8.0, 10.0), cores=["fume", "vinho", "preto"]),
    dict(slug="arco", nome="Arco", tipo="acetato", A=50, B=27, DBL=20, haste=145,
         lente=lambda: superelipse(50, 27, 2.15, 4.5, achata=.30),
         fora=dict(n=2.25, n_topo=6.0, achata=.36),
         aro=(3.6, 2.8, 2.6, 3.6), ponte=(8.4, 2.8, 0), espessura=2.0, ponta=(9.6, 4.6, 7.5), plaqueta=(1.6, 4.4),
         haste_h=(10.0, 7.0, 9.0), cores=["oliva", "osso", "tartaruga"]),
]
POR_SLUG = {m["slug"]: m for m in MODELOS}
for _m in MODELOS:
    if "fora" in _m:
        _m["fora"] = (lambda mm, kk: lambda: _fora(mm, **kk))(_m, dict(_m["fora"]))
