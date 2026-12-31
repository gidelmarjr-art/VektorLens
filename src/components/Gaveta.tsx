"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { pausarRolagem } from "./Rolagem";

/** Painel lateral sobre <dialog>: foco preso, Esc e clique fora nativos. O conteúdo fica até o painel terminar de sair. */
export function Gaveta({ nome, aberta, fechar, titulo, children }: { nome: string; aberta: boolean; fechar: () => void; titulo: string; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  const [cheia, setCheia] = useState(aberta);
  if (aberta && !cheia) setCheia(true);
  useEffect(() => {
    const d = r.current!;
    if (aberta && !d.open) { d.showModal(); pausarRolagem(true); }
    if (!aberta && d.open) { d.close(); }
    const t = aberta ? 0 : window.setTimeout(() => setCheia(false), 600);
    return () => { clearTimeout(t); if (aberta) pausarRolagem(false); };
  }, [aberta]);
  return (
    <dialog ref={r} className="gaveta" style={{ viewTransitionName: `gaveta-${nome}` } as CSSProperties} aria-label={titulo} onClose={fechar} onClick={(e) => e.target === r.current && fechar()} data-lenis-prevent>
      <div className="gaveta-corpo">
        <header><h2>{titulo}</h2><button className="fechar" onClick={fechar}>Fechar</button></header>
        {cheia && children}
      </div>
    </dialog>
  );
}
