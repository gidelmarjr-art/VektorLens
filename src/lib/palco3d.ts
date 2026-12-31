import type { Cena, Medida } from "./cena3d";

export type Palco = Pick<Cena, "mostrar" | "lente" | "chegada" | "destruir">;

/** Há placa de vídeo de verdade? Sem ela, compilar a cena segura o navegador inteiro, então não vale adiantar. */
export function temPlaca() {
  try {
    const g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    g?.getExtension("WEBGL_lose_context")?.loseContext(); return !!g;
  } catch { return false; }
}

/** Monta a tela dentro de `dono` e liga ponteiro, tamanho e visibilidade à cena, que roda fora da linha principal da página. */
export async function abrirPalco(dono: HTMLElement, op: { livre?: boolean; calmo?: boolean }): Promise<Palco> {
  const tela = document.createElement("canvas"); dono.append(tela);
  const medida = (): Medida => ({ w: dono.clientWidth, h: dono.clientHeight, k: Math.min(devicePixelRatio, 2) });
  let c: Cena, fim = () => {};
  try {
    if (typeof Worker === "function" && "transferControlToOffscreen" in tela) {
      const w = new Worker(new URL("./cena3d.worker.ts", import.meta.url), { type: "module" }), espera = new Map<number, [() => void, (e: Error) => void]>(); let n = 0;
      w.onmessage = (e) => { const p = espera.get(e.data.n); espera.delete(e.data.n); if (e.data.erro) p?.[1](new Error(e.data.erro)); else p?.[0](); };
      w.onerror = (e) => { espera.forEach((p) => p[1](new Error(e.message || "worker"))); espera.clear(); };
      const pede = (f: string, a: unknown[], t: Transferable[] = []) => new Promise<void>((ok, no) => { espera.set(++n, [ok, no]); w.postMessage({ f, a, n }, t); });
      const manda = (f: string) => (...a: unknown[]) => w.postMessage({ f, a });
      fim = () => w.terminate();
      const fora = tela.transferControlToOffscreen();
      await pede("criar", [fora, { ...op, ...medida(), origem: location.origin }], [fora]);
      c = { mostrar: (...a) => pede("mostrar", a), lente: manda("lente"), chegada: manda("chegada"), medir: manda("medir"), visivel: manda("visivel"), olhar: manda("olhar"), pegar: manda("pegar"), arrastar: manda("arrastar"), soltar: manda("soltar"), destruir: () => { manda("destruir")(); setTimeout(fim, 300); } };
    } else c = (await import("./cena3d")).criarCena(tela, { ...op, ...medida() });
  } catch (e) { fim(); tela.remove(); throw e; }

  const ro = new ResizeObserver(() => c.medir(medida())); ro.observe(dono);
  const io = new IntersectionObserver(([e]) => c.visivel(e.isIntersecting), { rootMargin: "80px" }); io.observe(dono);
  const corte = new AbortController(), o = { signal: corte.signal };
  let x0 = 0, y0 = 0, preso = false;
  const solta = () => { if (preso) { preso = false; c.soltar(); } };
  tela.addEventListener("pointerdown", (e) => { preso = true; x0 = e.clientX; y0 = e.clientY; tela.setPointerCapture(e.pointerId); c.pegar(); }, o);
  tela.addEventListener("pointermove", (e) => {
    if (preso) c.arrastar(e.clientX - x0, e.pointerType === "mouse" ? e.clientY - y0 : 0);
    else if (e.pointerType === "mouse") { const b = tela.getBoundingClientRect(); c.olhar((e.clientX - b.x) / b.width - .5, (e.clientY - b.y) / b.height - .5); }
  }, o);
  tela.addEventListener("pointerup", solta, o); tela.addEventListener("pointercancel", solta, o);
  tela.addEventListener("pointerleave", () => { if (!preso) c.olhar(0, 0); }, o);
  return { mostrar: c.mostrar, lente: c.lente, chegada: c.chegada, destruir() { corte.abort(); ro.disconnect(); io.disconnect(); c.destruir(); tela.remove(); } };
}
