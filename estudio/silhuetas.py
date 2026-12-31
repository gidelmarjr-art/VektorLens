"""Silhuetas frontais em SVG (mm) a partir da própria geometria."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from skimage.measure import find_contours
import malha, modelos

out = {}
def d(P, fecha=True):
    return "M" + "L".join(f"{x:.1f},{-z:.1f}" for x, z in P) + ("Z" if fecha else "")
for m in modelos.MODELOS:
    cx, W2 = malha.medidas(m); L = malha.reamostra(m["lente"](), 56); s = ""
    if m["tipo"] in ("acetato", "misto"):
        V, F, _ = malha.frente_sdf(m, .9)
        # corte no plano médio da peça, sem a curvatura
        y = V[:, 1] - V[:, 0] ** 2 / (2 * malha.RAIO)
        seg = []
        for t in F:
            a = y[t]; cr = [(i, j) for i, j in ((0, 1), (1, 2), (2, 0)) if (a[i] > 0) != (a[j] > 0)]
            if len(cr) == 2:
                p = [V[t[i]] + (V[t[j]] - V[t[i]]) * (0 - a[i]) / (a[j] - a[i]) for i, j in cr]; seg.append((p[0][[0, 2]], p[1][[0, 2]]))
        key = lambda p: (round(float(p[0]), 2), round(float(p[1]), 2)); viz = {}
        for a, b in seg: viz.setdefault(key(a), []).append(key(b)); viz.setdefault(key(b), []).append(key(a))
        vis = set()
        for k in list(viz):
            if k in vis: continue
            c = [k]; vis.add(k); at = k
            while True:
                pr = [q for q in viz[at] if q not in vis]
                if not pr: break
                at = pr[0]; vis.add(at); c.append(at)
            if len(c) > 40: s += d(malha.reamostra(np.array(c), max(40, len(c) // 5)))
    if m["tipo"] != "acetato":
        for l in (-1, 1): s += d((L + [cx, 0]) * [l, 1])
        for i, zb in enumerate(m["ponte"]):
            j = np.argmin(np.abs(L[:, 1] - zb) + (L[:, 0] > 0) * 99); x = cx + L[j][0]; t = np.linspace(-1, 1, 9)
            s += d(np.stack([t * x, zb + (3.4 if i == 0 else 1) * (1 - t ** 2)], 1), False)
        if m["tipo"] != "misto":
            for l in (-1, 1): s += d(np.array([[(cx + m["A"] / 2 - 1.5) * l, m["ponta"][0]], [(W2 + 1) * l, m["ponta"][0]]]), False)
    out[m["slug"]] = s
json.dump(out, open("frontend/src/lib/catalogo/silhuetas.json", "w"))
print({k: len(v) for k, v in out.items()})
