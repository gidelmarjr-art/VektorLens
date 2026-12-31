"use client";
import Image, { type ImageProps } from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

/** Imagem que aparece aos poucos quando chega depois da página. Se já estava em cache, entra direto. */
export function Foto({ className = "", onPronta, ...p }: ImageProps & { onPronta?: () => void }) {
  const r = useRef<HTMLImageElement>(null);
  const [e, set] = useState<"" | "ja" | "ok">("");
  useLayoutEffect(() => { if (r.current?.complete && r.current.naturalWidth) set("ja"); }, []);
  return <Image {...p} ref={r} className={`foto ${e} ${className}`} onLoad={() => { set((v) => v || "ok"); onPronta?.(); }} />;
}

/** Pilha de imagens: ao mudar o src, a nova só entra depois de carregada e se dissolve sobre a anterior. */
export function Cruza({ src, alt, className = "", ...p }: Omit<ImageProps, "src"> & { src: string }) {
  const [pilha, set] = useState([{ s: src, n: 0, ok: true }]);
  const topo = pilha[pilha.length - 1];
  if (topo.s !== src) set([...pilha.filter((x) => x.ok).slice(-1), { s: src, n: topo.n + 1, ok: false }]);
  return pilha.map((x) => (
    <Image key={x.n} {...p} src={x.s} alt={x === topo ? alt : ""} loading={x.n ? "eager" : p.loading} className={`${className} ${x.n ? `cruza ${x.ok ? "ok" : ""}` : ""}`}
      onLoad={() => set((l) => l.map((y) => (y.n === x.n ? { ...y, ok: true } : y)))}
      onAnimationEnd={() => set((l) => l.filter((y) => y.n >= x.n))} />
  ));
}
