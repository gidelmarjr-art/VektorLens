"use client";
import { useEffect, useRef } from "react";
import { semMovimento } from "@/components/base/Rolagem";
import { useLoja } from "@/components/compra/Loja";
import { modeloDe } from "@/lib/catalogo/catalogo";
import { Palavras, Revela } from "@/components/base/Revela";

/** Campo vetorial: cada traço aponta para o cursor e se curva em volta da armação, como um mapa de medidas. */
export function Campo() {
  const { provar } = useLoja();
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = r.current!, g = cv.getContext("2d")!, m = modeloDe("eixo")!;
    const forma = new Path2D(m.silhueta), parado = semMovimento();
    let w = 0, h = 0, esc = 1, vis = false, id = 0, t0 = performance.now(), mx = 0, my = 0, ax = 0, ay = 0, dentro = 0, alvo = 0;
    let pts: { x: number; y: number; a: number; r: number; d: number }[] = [];
    const TONS = 24, faixas: number[][] = Array.from({ length: TONS + 1 }, () => []);
    const teste = document.createElement("canvas").getContext("2d")!;
    const mede = () => {
      const k = Math.min(devicePixelRatio, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * k; cv.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
      esc = Math.min(w * .6, 620) / 140; pts = [];
      const passo = w < 700 ? 22 : 26;
      for (let y = passo / 2; y < h; y += passo) for (let x = (Math.round(y / passo) % 2 ? passo / 2 : 0); x < w; x += passo) {
        const X = (x - w / 2) / esc, Y = (y - h / 2) / esc;
        const borda = Math.hypot((x - w / 2) / (w * .5), (y - h / 2) / (h * .5)); if (borda > 1) continue;
        teste.lineWidth = 26 / esc; if (teste.isPointInStroke(forma, X, Y) || teste.isPointInPath(forma, X, Y)) continue;
        pts.push({ x, y, a: 0, r: borda, d: Math.hypot(x - w / 2, y - h / 2) });
      }
      desenha(performance.now(), true);
    };
    const desenha = (t: number, ja = false) => {
      const e = parado ? 1 : Math.min(1, (t - t0) / 2200); dentro += (alvo - dentro) * .06; ax += (mx - ax) * .1; ay += (my - ay) * .1;
      g.clearRect(0, 0, w, h); g.lineCap = "round"; g.lineWidth = 1; for (const f of faixas) f.length = 0;
      const raio = Math.max(w, h) * .62 * (1 - (1 - e) ** 3);
      for (const p of pts) {
        const dx = p.x - w / 2, dy = (p.y - h / 2) * 1.7, base = Math.atan2(dx, -dy) + Math.sin(t * .0004 + p.d * .012) * .22 * (parado ? 0 : 1);
        const cx = ax - p.x, cy = ay - p.y, q = Math.hypot(cx, cy), f = dentro * Math.exp(-((q / 190) ** 2));
        let d = Math.atan2(cy, cx) - base; d = Math.atan2(Math.sin(d), Math.cos(d)); const alvoA = base + d * f;
        let dif = alvoA - p.a; dif = Math.atan2(Math.sin(dif), Math.cos(dif)); p.a += ja ? dif : dif * .16;
        const some = Math.min(1, Math.max(0, (raio - p.d) / 90)); if (!some) continue;
        const L = 5.5 + f * 6, c = Math.cos(p.a) * L, s = Math.sin(p.a) * L;
        const n = Math.round(some * (1 - p.r ** 2) * (.42 + f * .55) * TONS); if (n > 0) faixas[Math.min(TONS, n)].push(p.x - c, p.y - s, p.x + c, p.y + s);
      }
      g.strokeStyle = "#24464e"; // traços do mesmo tom saem numa pincelada só
      faixas.forEach((f, n) => { if (!f.length) return; g.globalAlpha = n / TONS; g.beginPath(); for (let i = 0; i < f.length; i += 4) { g.moveTo(f[i], f[i + 1]); g.lineTo(f[i + 2], f[i + 3]); } g.stroke(); }); g.globalAlpha = 1;
      // armação desenhada como quem mede
      g.save(); g.translate(w / 2, h / 2); g.scale(esc, esc); g.lineWidth = 1.3 / esc; g.strokeStyle = "#10191c"; const comp = 900; g.setLineDash([comp]); g.lineDashOffset = comp * (1 - Math.min(1, e * 1.15)); g.stroke(forma); g.restore();
      const cota = Math.max(0, (e - .62) / .38); if (cota) {
        const med = m.medidas, y = h / 2 + 27 * esc, meio = ((med.lente + med.ponte) / 2) * esc; g.globalAlpha = cota; g.strokeStyle = g.fillStyle = "#5c6a6d"; g.lineWidth = 1;
        g.beginPath(); g.moveTo(w / 2 - meio * cota, y); g.lineTo(w / 2 + meio * cota, y); for (const s of [-1, 1]) { g.moveTo(w / 2 + s * meio * cota, y - 6); g.lineTo(w / 2 + s * meio * cota, y + 6); } g.stroke();
        g.font = `13px ${getComputedStyle(cv).fontFamily}`; g.textAlign = "center"; g.fillText(`${med.lente + med.ponte} mm entre centros`, w / 2, y + 22);
        g.fillStyle = "#efbf2f"; for (const s of [-1, 1]) { g.fillRect(w / 2 + s * meio - 6, h / 2 - .8, 12, 1.6); g.fillRect(w / 2 + s * meio - .8, h / 2 - 6, 1.6, 12); } g.globalAlpha = 1;
      }
    };
    const laco = (t: number) => { if (!vis) return; desenha(t); id = requestAnimationFrame(laco); };
    let viu = false;
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(id); if (vis && !parado) { if (!viu) { viu = true; t0 = performance.now(); } id = requestAnimationFrame(laco); } }, { threshold: .15 });
    const ro = new ResizeObserver(mede); ro.observe(cv); io.observe(cv);
    const mv = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.x; my = e.clientY - b.y; alvo = 1; }, sai = () => { alvo = 0; };
    cv.addEventListener("pointermove", mv); cv.addEventListener("pointerleave", sai);
    return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); cv.removeEventListener("pointermove", mv); cv.removeEventListener("pointerleave", sai); };
  }, []);
  return (
    <section className="campo-sec">
      <canvas ref={r} role="img" aria-label="Mapa de medidas em volta do modelo Eixo" />
      <Revela><h2><Palavras t="Calibrada para o seu rosto" /></h2>
      <p className="sobe">Distância entre as pupilas, altura da lente, abertura das hastes. O especialista mede com a armação no rosto e a lente é cortada para esses números.</p>
      <button className="risco sobe" onClick={() => provar(null)}>Agendar calibração</button></Revela>
    </section>
  );
}
