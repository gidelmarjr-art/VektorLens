import { criarCena, type Cena } from "./cena3d";

/** Recebe do palco { f: função da cena, a: argumentos, n: número do pedido quando há resposta }. */
let cena: Cena | null = null;
const responde = (m: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m);
self.onmessage = async (e: MessageEvent) => {
  const { f, a, n } = e.data;
  try {
    if (f === "criar") cena = criarCena(a[0], a[1]);
    else await (cena as unknown as Record<string, (...x: unknown[]) => unknown>)?.[f]?.(...a);
    if (n) responde({ n });
  } catch (err) { if (n) responde({ n, erro: String(err) }); }
};
