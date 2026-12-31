"use client";
import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Marca o bloco quando ele entra na tela; o movimento todo é CSS, fora da linha principal. */
export function Revela({ children, className = "", como: Tag = "div" }: { children: ReactNode; className?: string; como?: "div" | "header" | "li" }) {
  const r = useRef<HTMLElement>(null);
  const [viu, set] = useState(false);
  useLayoutEffect(() => { // não useEffect: numa troca de página ele só rodaria depois da dissolução
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); io.disconnect(); } }, { rootMargin: "0px 0px -14% 0px" });
    io.observe(r.current!); return () => io.disconnect();
  }, []);
  return <Tag ref={r as never} className={`revela ${viu ? "viu" : ""} ${className}`}>{children}</Tag>;
}

/** Texto cujas palavras sobem de dentro da própria linha, como no hero. Quebre linhas com \n. */
export function Palavras({ t }: { t: string }) {
  let i = 0;
  return t.split("\n").map((l, k) => <span key={k}>{k > 0 && <br />}{l.split(" ").map((p, j) => <Fragment key={j}><span className="pal"><span style={{ "--i": i++ } as CSSProperties}>{p}</span></span>{" "}</Fragment>)}</span>);
}
