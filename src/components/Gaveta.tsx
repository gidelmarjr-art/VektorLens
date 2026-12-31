"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { pausarRolagem } from "./Rolagem";

/** Painel lateral sobre <dialog>: foco preso, Esc e clique fora nativos. */
export function Gaveta({ aberta, fechar, titulo, children }: { aberta: boolean; fechar: () => void; titulo: string; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = r.current!;
    if (aberta && !d.open) { d.showModal(); pausarRolagem(true); }
    if (!aberta && d.open) { d.close(); }
    return () => { if (aberta) pausarRolagem(false); };
  }, [aberta]);
  return (
    <dialog ref={r} className="gaveta" aria-label={titulo} onClose={fechar} onClick={(e) => e.target === r.current && fechar()} data-lenis-prevent>
      <div className="gaveta-corpo">
        <header><h2>{titulo}</h2><button className="fechar" onClick={fechar}>Fechar</button></header>
        {aberta && children}
      </div>
    </dialog>
  );
}
