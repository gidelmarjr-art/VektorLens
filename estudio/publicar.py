"""Converte os renders para o site: python estudio/publicar.py <pasta dos renders>
Fotos vão para frontend/public/fotos; as pastas montagem-larga e montagem-alta (de montagem.py) viram os filmes da abertura em frontend/public/montagem.
Para os filmes é preciso o ffmpeg no PATH ou na variável FFMPEG."""
import hashlib, json, os, shutil, subprocess, sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
RAIZ = pathlib.Path(__file__).parent.parent / "frontend" / "public"


def fotos(de):
    para = RAIZ / "fotos"; (para / "hero").mkdir(parents=True, exist_ok=True); n = 0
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
            if f.stem == "hero-16": sombra(Image.open(f), para / "hero" / "sombra.webp"); grao(para / "hero" / "grao.png")
    print(n, "arquivos em", para)


def sombra(im, alvo):
    """Sombra da hero pronta: um filtro de desfoque no navegador seria refeito a cada quadro. Quadro 20% mais largo e 56% mais alto."""
    k = im.width / 1411; g = Image.new("L", (int(im.width * 1.2), int(im.height * 1.56)), 0); g.paste(im.getchannel("A"), (int(im.width * .1), int(im.height * .28 + 60 * k)))
    g = g.filter(ImageFilter.GaussianBlur(50 * k)).resize((720, round(720 * g.height / g.width)), Image.LANCZOS)
    a = np.asarray(g, float) * .35 + np.random.default_rng(1).uniform(-.5, .5, (g.height, g.width)); s = Image.new("RGBA", g.size, (6, 18, 22, 0)); s.putalpha(Image.fromarray(np.clip(np.round(a), 0, 255).astype("uint8")))
    s.save(alvo, quality=60, alpha_quality=100, method=6)


def grao(alvo, n=128):
    """Grão fino para quebrar as faixas dos degradês escuros."""
    r = np.random.default_rng(5); v = r.integers(0, 2, (n, n)) * 255; a = r.integers(0, 6, (n, n))
    Image.fromarray(np.stack([v, a], -1).astype("uint8"), "LA").save(alvo, optimize=True)


def versoes():
    """Guarda a impressão digital de cada filme: ela vai no endereço e obriga o navegador a buscar o arquivo novo."""
    v = {n: hashlib.md5(f.read_bytes()).hexdigest()[:8] if (f := RAIZ / "montagem" / f"{n}.mp4").exists() else "0" for n in ("larga", "alta", "leve")}
    (RAIZ.parent / "src/lib/abertura/filmes.json").write_text(json.dumps(v) + "\n", encoding="utf-8")


def filme(de, alvo, crf, fps=60):
    """H.264 com a transparência empilhada: em cima a cor já multiplicada pela opacidade, embaixo a opacidade (ver frontend/src/lib/abertura/montagem.ts)."""
    qs = sorted(de.glob("q-*.png")); assert qs and int(qs[-1].stem[2:]) == len(qs) - 1, f"faltam quadros em {de}"
    w, h = Image.open(qs[0]).size; alvo.parent.mkdir(parents=True, exist_ok=True); ff = os.environ.get("FFMPEG") or shutil.which("ffmpeg"); assert ff, "ffmpeg não encontrado"
    meio = alvo.with_suffix(".parcial.mp4")   # só vira o arquivo do site depois de pronto
    cmd = [ff, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h * 2}", "-r", str(fps), "-i", "-", "-an", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-g", "120",
           "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(meio)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for q in qs:
        im = np.asarray(Image.open(q).convert("RGBA"), np.float32); a = im[..., 3:] / 255; p.stdin.write(np.vstack([np.round(im[..., :3] * a), np.repeat(im[..., 3:], 3, 2)]).astype(np.uint8).tobytes())
    p.stdin.close(); assert p.wait() == 0; meio.replace(alvo); print(alvo.name, f"{w}x{h}", len(qs), "quadros", round(alvo.stat().st_size / 1e6, 2), "MB")


def leve():
    """O filme de tela larga com menos pontos e metade dos quadros, para navegadores sem placa de vídeo. O último quadro é o mesmo: é ele que se troca pela hero."""
    de, para = RAIZ / "montagem/larga.mp4", RAIZ / "montagem/leve.mp4"; ff = os.environ.get("FFMPEG") or shutil.which("ffmpeg"); assert ff, "ffmpeg não encontrado"
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(de), "-an", "-vf", "select=not(mod(n\\,2)),setpts=N/30/TB,scale=1280:1972:flags=lanczos", "-r", "30", "-c:v", "libx264", "-preset", "slow", "-tune", "fastdecode", "-crf", "20",
                    "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(para)], check=True)


if __name__ == "__main__":
    de = pathlib.Path(sys.argv[1]); fotos(de)
    for nome, crf in (("larga", 20), ("alta", 22)):
        if (de / f"montagem-{nome}").is_dir(): filme(de / f"montagem-{nome}", RAIZ / "montagem" / f"{nome}.mp4", crf)
    leve(); versoes()
