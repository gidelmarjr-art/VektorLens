"""Geometria das armações: campo de distância (SDF) para acetato, varredura para metal e hastes."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes, find_contours
from matplotlib.path import Path

LEVE = False  # versão para a web: menos segmentos nas partes lisas
RAIO = 340.0  # curvatura da frente (mm)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def reamostra(P, n):
    Q = np.vstack([P, P[:1]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    t = np.linspace(0, s[-1], n, endpoint=False)
    return np.stack([np.interp(t, s, Q[:, i]) for i in range(2)], 1)


def dist_contorno(pts, C):
    """Distância com sinal a um contorno fechado (negativa dentro)."""
    C = reamostra(C, 2400)
    nxt = np.roll(C, -1, 0)
    _, i = cKDTree(C).query(pts)
    best = np.full(len(pts), 1e9)
    for j in (i, (i - 1) % len(C)):
        a, b = C[j], nxt[j]
        ab = b - a
        t = np.clip(((pts - a) * ab).sum(1) / (ab * ab).sum(1), 0, 1)
        best = np.minimum(best, np.linalg.norm(pts - a - ab * t[:, None], axis=1))
    return np.where(Path(C).contains_points(pts), -best, best)


def capsula(X, Z, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    ab = b - a
    t = np.clip(((X - a[0]) * ab[0] + (Z - a[1]) * ab[1]) / (ab @ ab), 0, 1)
    return np.hypot(X - a[0] - ab[0] * t, Z - a[1] - ab[1] * t) - (ra + (rb - ra) * t)


def curva(V):
    V = V.copy()
    V[:, 1] += V[:, 0] ** 2 / (2 * RAIO)
    return V


def medidas(m):
    cx = (m["A"] + m["DBL"]) / 2
    borda = cx + m["A"] / 2
    if m["tipo"] in ("acetato", "misto"):
        W2 = borda + m["aro"][3] + m["ponta"][2] * 0.62
    else:
        W2 = borda + 4.2
    return cx, W2


def frente_sdf(m, passo=0.35):
    """Frente em acetato. Devolve (V, F, normais)."""
    cx, W2 = medidas(m)
    L = m["lente"]()
    topo, base, nasal, temp = m["aro"]
    B2 = m["B"] / 2
    zmax = max(B2 + topo, m["ponta"][0] + m["ponta"][1]) + 12
    xs = np.arange(-1.2, W2 + 4, passo)
    zs = np.arange(-B2 - base - 4, zmax, passo)
    X, Z = np.meshgrid(xs, zs, indexing="ij")
    P = np.stack([X.ravel(), Z.ravel()], 1)
    dl = dist_contorno(P - [cx, 0], L).reshape(X.shape)
    campo = dist_contorno(P - [cx, 0], m["fora"]()).reshape(X.shape)
    ze, he, prol = m["ponta"]
    borda = cx + m["A"] / 2
    # ponteira: caixa arredondada que nasce na linha do topo e segue até a dobradiça
    c0, meio = W2 - 7.0, 7.0
    qx, qz = np.abs(X - c0) - meio + 2.4, np.abs(Z - ze) - he + 2.4
    pontaL = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0) - 2.4
    campo = smin(campo, pontaL, 6.5)
    if m["tipo"] == "acetato":
        zb, hb, chave = m["ponte"]
        arco = zb + .9 - X ** 2 / 120
        ponte = np.maximum(np.abs(Z - arco) - hb, np.abs(X) - m["DBL"] / 2)
        campo = smin(campo, ponte, 6.0)
        if chave:
            furo = np.hypot(X, (Z - (zb - hb - chave * .55)) * .82) - chave
            campo = np.maximum(campo, -furo)
    furo_lente = -(dl + 0.35)
    if m["tipo"] == "misto":
        # sobrancelha: só a parte de cima do aro
        corte = (4.5 - 3.0 * np.clip((X - cx) / (m["A"] / 2), -1.3, 1.4) ** 2) - Z
        campo = -smin(-campo, -corte, 2.4)
        campo = np.maximum(campo, (m["DBL"] / 2 + .3) - X - 1.2)
    solido = np.maximum(campo, furo_lente)
    # contorno exato -> distância exata (cantos com raio uniforme)
    Xm = np.concatenate([-xs[::-1][: -int(round(2.4 / passo)) or None], xs])
    d2 = _redistancia(solido, xs, zs)
    h = m["espessura"]
    r = 1.15 if m["tipo"] == "acetato" else 1.3
    ys = np.arange(-h - 2, h + 9.5, passo)
    D2 = d2[:, None, :]
    Y = ys[None, :, None]
    # a ponteira é mais grossa que o aro: o acetato cresce para a têmpora
    H = h + 0.9 * np.clip((X - borda) / 8, 0, 1)
    H = H[:, None, :]
    centro = (H - h)
    qx, qy = D2 + r, np.abs(Y - centro) - H + r
    F = np.minimum(np.maximum(qx, qy), 0) + np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - r
    if m["tipo"] == "acetato":
        XX = X[:, None, :]; ZZ = Z[:, None, :]
        px0 = m["DBL"] / 2 - 1.0
        a = np.radians(28); pz, pr = m.get("plaqueta", (-2.5, 6.2))
        dx, dy, dz = XX - px0, Y - (h + 2.6), ZZ - pz
        inc = np.radians(14)
        dx, dz = dx * np.cos(inc) + dz * np.sin(inc), -dx * np.sin(inc) + dz * np.cos(inc)
        u, v = dx * np.cos(a) - dy * np.sin(a), dx * np.sin(a) + dy * np.cos(a)
        rr = np.array([1.5, 3.6, pr])
        k0 = np.sqrt((u / rr[0]) ** 2 + (v / rr[1]) ** 2 + (dz / rr[2]) ** 2)
        k1 = np.sqrt((u / rr[0] ** 2) ** 2 + (v / rr[1] ** 2) ** 2 + (dz / rr[2] ** 2) ** 2) + 1e-6
        F = smin(F, k0 * (k0 - 1) / k1, 2.2)
        F = np.maximum(F, -(dl[:, None, :] + .35))
    # espelha em x (a grade começa em -1.2 para a emenda ficar exata)
    n0 = int(round(1.2 / passo))
    F = F[n0:]
    x0 = xs[n0]
    Fm = np.concatenate([F[1:][::-1], F], 0)
    xini = x0 - (len(F) - 1) * passo
    Fs = gaussian_filter(Fm, 0.7)
    V, T, _, _ = marching_cubes(Fs, 0.0)
    g = np.stack([map_coordinates(gaussian_filter(np.gradient(Fs, axis=i), .8), V.T, order=1) for i in range(3)], 1)
    V = V * passo + [xini, ys[0], zs[0]]
    g[:, 1] -= g[:, 0] * (V[:, 0] / RAIO)
    g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
    return curva(V), T, g


def _redistancia(f, xs, zs):
    cs = [np.stack([np.interp(c[:, 0], range(len(xs)), xs), np.interp(c[:, 1], range(len(zs)), zs)], 1)
          for c in find_contours(np.pad(f, 0), 0.0) if len(c) > 20]
    pts = []
    for c in cs:
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
        t = np.arange(0, s[-1], 0.05)
        pts.append(np.stack([np.interp(t, s, c[:, 0]), np.interp(t, s, c[:, 1])], 1))
    X, Z = np.meshgrid(xs, zs, indexing="ij")
    d, _ = cKDTree(np.vstack(pts)).query(np.stack([X.ravel(), Z.ravel()], 1))
    return np.where(f < 0, -1, 1) * d.reshape(X.shape)


def grade(nl, nc, fecha_l=False, off=0):
    F = []
    for i in range(nl if fecha_l else nl - 1):
        for j in range(nc):
            a, b = i * nc + j, i * nc + (j + 1) % nc
            c, d = ((i + 1) % nl) * nc + (j + 1) % nc, ((i + 1) % nl) * nc + j
            F.append((off + a, off + b, off + c, off + d))
    return F


def secao(n, exp=4.0):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    r = (np.abs(c) ** exp + np.abs(s) ** exp) ** (-1 / exp)
    return np.stack([r * c, r * s], 1)


def varre(C, eu, ev, su, sv, exp=4, n=20, fechado=False, pontas=True):
    """Varre uma seção (su x sv) pela curva C com eixos eu, ev por ponto."""
    S = secao(n, exp)
    C, eu, ev = map(np.asarray, (C, eu, ev))
    su = np.broadcast_to(su, len(C)); sv = np.broadcast_to(sv, len(C))
    V = (C[:, None] + eu[:, None] * (S[None, :, :1] * su[:, None, None])
         + ev[:, None] * (S[None, :, 1:] * sv[:, None, None])).reshape(-1, 3)
    F = grade(len(C), n, fechado)
    if not fechado and pontas:
        F += [tuple(range(n - 1, -1, -1)), tuple((len(C) - 1) * n + k for k in range(n))]
    return V, F


def tubo(P, r, n=12, exp=2):
    P = np.asarray(P, float)
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    ref = np.array([0, 1.0, 0]) if abs(T[:, 1]).mean() < .8 else np.array([0, 0, 1.0])
    U = np.cross(T, ref); U /= np.linalg.norm(U, axis=1, keepdims=True)
    W = np.cross(T, U)
    return varre(P, U, W, r, r, exp, n)


def bez(p0, p1, p2, p3, n=24):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = (np.array(p, float) for p in (p0, p1, p2, p3))
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def aro_metal(m, lado, larg=.62, prof=1.25, res=220):
    if LEVE: res = 128
    cx, _ = medidas(m)
    C = reamostra(m["lente"](), res)
    T = np.roll(C, -1, 0) - np.roll(C, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    Nn = np.stack([T[:, 1], -T[:, 0]], 1)
    P = np.stack([(C[:, 0] + Nn[:, 0] * .25 + cx) * lado, np.zeros(res), C[:, 1] + Nn[:, 1] * .25], 1)
    eu = np.stack([Nn[:, 0] * lado, np.zeros(res), Nn[:, 1]], 1)
    ev = np.tile([0, 1.0, 0], (res, 1))
    V, F = varre(P, eu, ev, larg, prof, 3, 16, True)
    return curva(V), F


def lente(m, lado, rings=14, seg=160, esp=1.9, base=140.0):
    if LEVE: rings, seg = 5, 96
    cx, _ = medidas(m)
    C = reamostra(m["lente"](), seg) * (1.006 if m["tipo"] != "flutuante" else 1.0)
    rm2 = (C ** 2).sum(1).mean()
    V, F = [], []
    for face, off in ((0, -esp / 2), (1, esp / 2)):
        ini = len(V); V.append((cx * lado, off - rm2 / (2 * base), 0))
        for k in range(1, rings + 1):
            f = (k / rings)
            if m["tipo"] == "flutuante" and k == rings:
                f = 1.0
            for p in C * f:
                V.append(((p[0] + cx) * lado, off + ((p ** 2).sum() - rm2) / (2 * base), p[1]))
        for j in range(seg):
            a, b = ini + 1 + j, ini + 1 + (j + 1) % seg
            F.append((ini, a, b) if face else (ini, b, a))
        for k in range(rings - 1):
            for j in range(seg):
                a = ini + 1 + k * seg + j; b = ini + 1 + k * seg + (j + 1) % seg
                q = (a, a + seg, b + seg, b)
                F.append(q if face else q[::-1])
    ini2 = 1 + rings * seg
    for j in range(seg):
        a = 1 + (rings - 1) * seg + j; b = 1 + (rings - 1) * seg + (j + 1) % seg
        F.append((a, b, b + ini2, a + ini2))
    V = np.array(V, float)
    if lado < 0:
        F = [f[::-1] for f in F]
    return curva(V), F


def haste_perfil(m, lado, res=110):
    """Eixo da haste: distância s, pontos P, eixos (para fora, para cima), espessura E e altura H em cada ponto."""
    cx, W2 = medidas(m)
    Lh = m["haste"]; h0, h1, h2 = m["haste_h"]
    acet = m["tipo"] in ("acetato", "misto")
    ze = m["ponta"][0]
    x0 = (W2 - (3.6 if acet else 1.2)); y0 = x0 ** 2 / (2 * RAIO) + (m.get("espessura", 1.2) * 1.55 + 1.6 if acet else 3.2)
    s = np.r_[0, .25, .7, np.linspace(1.4, Lh - 4, res), Lh - 2.4, Lh - 1.2, Lh - .4, Lh]
    dobra = Lh - 47
    ang = np.radians(38) * np.clip((s - dobra) / 34, 0, 1) ** 1.15
    ds = np.diff(s, prepend=0)
    y = y0 + np.cumsum(np.cos(ang) * ds); z = ze - np.cumsum(np.sin(ang) * ds)
    x = x0 - 3.5 * np.sin(np.pi * np.clip(s / Lh, 0, 1)) * -.55 - 7 * np.clip((s - 60) / 85, 0, 1) ** 2
    P = np.stack([x * lado, y, z], 1)
    # altura: módulo cheio na frente, afina antes da orelha, abre na ponteira
    def suave(a, b): 
        q = np.clip((s - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
    H = h0 + (h1 - h0) * suave(8, 88) + (h2 - h1) * suave(98, 130)
    E = np.full_like(s, 4.6 if acet else 1.7)
    E = E - (1.0 if acet else 0) * suave(40, 100) + (0 if acet else 2.0) * suave(86, 96)
    fim = np.sqrt(np.clip(1 - (np.clip(s - (Lh - 5), 0, 5) / 5) ** 2, 0.02, 1))
    ini = np.clip(.86 + s / 1.4 * .14, 0, 1)
    H, E = H * fim * ini, E * (0.35 + .65 * fim) * ini
    ev = np.stack([np.zeros_like(s), np.sin(ang), np.cos(ang)], 1)
    eu = np.tile([lado * 1.0, 0, 0], (len(s), 1))
    return s, P, eu, ev, E, H


def haste(m, lado, res=110):
    """Haste: reta até a orelha, depois curva. Retorna corpo e a posição da dobradiça."""
    s, P, eu, ev, E, H = haste_perfil(m, lado, 44 if LEVE else res)
    V, F = varre(P, eu, ev, E / 2, H / 2, 4.2 if m["tipo"] in ("acetato", "misto") else 3.2, 20 if LEVE else 28)
    if lado > 0:
        F = [f[::-1] for f in F]
    return V, F, s, P


def caixa(c, d, rot=0):
    v = np.array([(a, b, e) for a in (-1, 1) for b in (-1, 1) for e in (-1, 1)], float) * np.array(d) / 2
    a = np.radians(rot); v[:, 0], v[:, 2] = v[:, 0] * np.cos(a) - v[:, 2] * np.sin(a), v[:, 0] * np.sin(a) + v[:, 2] * np.cos(a)
    return v + np.array(c), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


def elipsoide(c, r, rz=0, rx=0, nu=20, nv=14):
    V, F = [], []
    for i in range(nv + 1):
        f = np.pi * i / nv
        for j in range(nu):
            t = 2 * np.pi * j / nu
            V.append((r[0] * np.sin(f) * np.cos(t), r[1] * np.sin(f) * np.sin(t), r[2] * np.cos(f)))
    V = np.array(V); a = np.radians(rz); b = np.radians(rx)
    V = np.stack([V[:, 0] * np.cos(b) + V[:, 2] * np.sin(b), V[:, 1], -V[:, 0] * np.sin(b) + V[:, 2] * np.cos(b)], 1)
    V = np.stack([V[:, 0] * np.cos(a) - V[:, 1] * np.sin(a), V[:, 0] * np.sin(a) + V[:, 1] * np.cos(a), V[:, 2]], 1)
    return V + np.array(c), grade(nv + 1, nu)


def pecas(m, passo=.35):
    """Todas as peças do modelo: [(grupo, V, F, normais|None)]; grupo define o material."""
    out = []
    cx, W2 = medidas(m); tipo = m["tipo"]; borda = cx + m["A"] / 2; ze = m["ponta"][0]
    if tipo in ("acetato", "misto"):
        V, F, N_ = frente_sdf(m, passo); out.append(("armacao", V, F, N_))
    L = m["lente"]()
    def ponto(ang):  # ponto do contorno na direção ang (graus)
        a = np.degrees(np.arctan2(L[:, 1], L[:, 0])); i = np.argmin(np.abs((a - ang + 180) % 360 - 180)); return L[i]
    for lado in (-1, 1):
        V, F = lente(m, lado); seg = 96 if LEVE else 160
        out.append(("lente", V, F[:-seg] if tipo == "flutuante" else F, None))
        if tipo == "flutuante": out.append(("borda", V, F[-seg:], None))
        if tipo in ("metal", "misto"):
            V, F = aro_metal(m, lado); out.append(("metal", V, F, None))
        V, F, s, P = haste(m, lado)
        if tipo in ("acetato", "misto"):
            out.append(("armacao", V, F, None))
            yb = P[0, 1]
            for k, dz in enumerate((-2.6, 0, 2.6)):
                c = np.array([(W2 - 7.0) * lado, yb - .2, ze + dz]); q = np.array([c - [0, 0, 1.15], c + [0, 0, 1.15]])
                V, F = tubo(np.linspace(q[0], q[1], 4), 1.35, 14); out.append(("metal", V, F, None))
            V, F = caixa(((W2 - 6.2) * lado, yb + 4.2, ze), (1.1, 9, 5.2)); out.append(("metal", V, F, None))
            # marca: traço diagonal em metal, o "vetor" da VektorLens
            yf = -m["espessura"] + (W2 - 5) ** 2 / (2 * RAIO)
            V, F = caixa(((W2 - 5.2) * lado, yf, ze + .2), (.75, .34, 4.2), -28 * lado); out.append(("marca", V, F, None))
        else:
            n = len(s); k = 20 if LEVE else 28
            corte = np.searchsorted(s, 90) * k
            Fa = [f for f in F if len(f) == 4 and max(f) < corte + k]; Fb = [f for f in F if len(f) != 4 or max(f) >= corte + k]
            Fa.append(tuple(range(k - 1, -1, -1)) if lado < 0 else tuple(range(k)))
            Fb = [f for f in Fb if not (len(f) > 4 and max(f) < k)]
            out.append(("metal", V, Fa, None)); out.append(("ponteira", V, Fb, None))
            # ponteira frontal ligando aro/lente à haste
            pe = ponto(np.degrees(np.arctan2(ze, m["A"] / 2)))
            a = np.array([(cx + pe[0]) * lado, (cx + pe[0]) ** 2 / (2 * RAIO), pe[1]]); b = P[0] + [0, 1.0, 0]
            Q = bez(a - [1.5 * lado if tipo == "flutuante" else 0, 1.2 if tipo == "flutuante" else 0, 0], a + [3.0 * lado, -.6, 0], b + [.3 * lado, -4.5, 0], b, 26)
            V, F = tubo(Q, 1.25, 12, 3); out.append(("metal", V, F, None))
            c = np.array([P[0, 0], P[0, 1] + .6, ze]); V, F = tubo(np.linspace(c - [0, 0, 2.7], c + [0, 0, 2.7], 5), 1.45, 14); out.append(("metal", V, F, None))
        if tipo != "acetato":
            # plaquetas e braços
            c = np.array([(m["DBL"] / 2 - 1.4) * lado, 6.4, -4.0])
            V, F = elipsoide(c, (1.25, 3.4, 6.0), rz=-32 * lado, rx=-13 * lado); out.append(("plaqueta", V, F, None))
            pn = ponto(180 - 8); a = np.array([(cx + pn[0]) * lado, .8, pn[1] - 2])
            V, F = tubo(bez(a, a + [-.5 * lado, 3.2, 1.5], c + [1.5 * lado, 1.5, 2.5], c + [.6 * lado, .4, 0]), .42, 8); out.append(("metal", V, F, None))
    if tipo in ("metal", "misto", "flutuante"):
        for i, zb in enumerate(m["ponte"]):
            ang = 180 - np.degrees(np.arcsin(np.clip(zb / (m["B"] / 2), -1, .97)))
            j = np.argmin(np.abs(L[:, 1] - zb) + (L[:, 0] > 0) * 99); p = L[j]
            x = cx + p[0]; o = 2.0 if tipo == "flutuante" else 0
            alt = 4.6 if i == 0 else 1.2
            Q = bez((-x - o, -1.1 if o else 0, zb), (-x * .45, -1.6, zb + alt), (x * .45, -1.6, zb + alt), (x + o, -1.1 if o else 0, zb), 40)
            Q[:, 1] += Q[:, 0] ** 2 / (2 * RAIO)
            V, F = tubo(Q, 1.15 if i == 0 else 1.0, 14, 2.6); out.append(("metal", V, F, None))
        if tipo == "flutuante":
            for lado in (-1, 1):
                for px, pz in ((m["DBL"] / 2 + 3.2, m["ponte"][0]), (borda - 3.4, ze)):
                    yb = px ** 2 / (2 * RAIO)
                    V, F = tubo(np.linspace((px * lado, yb - 2.0, pz), (px * lado, yb + 2.0, pz), 4), 1.15, 18); out.append(("metal", V, F, None))
    return out
