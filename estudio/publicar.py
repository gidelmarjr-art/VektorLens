"""Converte as fotos renderizadas para public/fotos: python estudio/publicar.py <pasta dos renders>"""
import sys, pathlib
from PIL import Image
de = pathlib.Path(sys.argv[1]); para = pathlib.Path(__file__).parent.parent / "public" / "fotos"
(para / "hero").mkdir(parents=True, exist_ok=True)
n = 0
for f in sorted(de.iterdir()):
    if f.name.startswith("_"): continue
    if f.suffix == ".jpg":
        alvo = para / f.name
        if alvo.exists() and alvo.stat().st_mtime > f.stat().st_mtime: continue
        Image.open(f).convert("RGB").save(alvo, quality=88, optimize=True, progressive=True); n += 1
    elif f.name.startswith("hero-"):
        alvo = para / "hero" / (f.stem[5:] + ".webp")
        if alvo.exists() and alvo.stat().st_mtime > f.stat().st_mtime: continue
        Image.open(f).save(alvo, quality=80, alpha_quality=85, method=4); n += 1
print(n, "arquivos em", para)
