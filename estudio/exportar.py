"""Exporta os modelos em GLB para o configurador e as medidas reais em JSON. Uso: python exportar.py [slug ...] (sem nada, todos)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
import malha, modelos
from cena import E

malha.LEVE = True
so = sys.argv[1:]; fora = json.load(open("frontend/src/lib/catalogo/medidas.json")) if so else {}
for m in modelos.MODELOS:
    if so and m["slug"] not in so: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    juntos = {}
    for g, V, F, N in malha.pecas(m, 1.0):
        juntos.setdefault(g, []).append((np.asarray(V) * E, F, N))
    for g, partes in juntos.items():
        mat = bpy.data.materials.new(g); mat.use_nodes = True
        obs = []
        for V, F, N in partes:
            me = bpy.data.meshes.new(g); me.from_pydata(V.tolist(), [], [tuple(int(i) for i in f) for f in F]); me.validate(); me.update()
            me.polygons.foreach_set("use_smooth", [g != "marca"] * len(me.polygons))
            if N is not None and len(N) == len(me.vertices): me.normals_split_custom_set_from_vertices(N.tolist())
            elif g != "marca": me.set_sharp_from_angle(angle=.87)
            co = np.array([v.co for v in me.vertices]); uv = me.uv_layers.new(name="UVMap")
            lado = np.ptp(co[:, 1]) > np.ptp(co[:, 0])  # haste usa (profundidade, altura); frente usa (largura, altura)
            idx = np.array([l.vertex_index for l in me.loops]); q = co[idx][:, [1 if lado else 0, 2]] / 7
            uv.data.foreach_set("uv", q.ravel()); me.materials.append(mat)
            o = bpy.data.objects.new(g, me); bpy.context.collection.objects.link(o); obs.append(o)
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        bpy.context.active_object.name = g
    cam = f"frontend/public/modelos/{m['slug']}.glb"
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(cam), export_format="GLB", export_yup=True, export_materials="EXPORT", export_animations=False)
    fora[m["slug"]] = dict(lente=m["A"], altura=m["B"], ponte=m["DBL"], haste=m["haste"], largura=round(malha.medidas(m)[1] * 2))
    print("ok", m["slug"], os.path.getsize(cam) // 1024, "KB", flush=True)
json.dump(fora, open("frontend/src/lib/catalogo/medidas.json", "w"), indent=1)

if so: sys.exit()

# textura de tartaruga repetível (mesmas cores do render)
from PIL import Image
rng = np.random.default_rng(7); n = 512
f = np.fft.fftfreq(n) * n; k = np.hypot(*np.meshgrid(f, f)); amp = np.where((k > 1.5) & (k < 40), np.maximum(k, 1) ** -1.9, 0)
r = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * amp).real; r = (r - r.min()) / np.ptp(r); r = np.clip((r - .5) * 1.5 + .5, 0, 1)
pal = [(0, "140803"), (.36, "2a0f05"), (.5, "4a1d09"), (.62, "8f4715"), (.8, "c98533"), (1, "dc9c48")]
cor = np.stack([np.interp(r, [p for p, _ in pal], [int(h[i:i + 2], 16) for _, h in pal]) for i in (0, 2, 4)], -1)
Image.fromarray(cor.astype("uint8")).save("frontend/public/modelos/tartaruga.jpg", quality=86)
