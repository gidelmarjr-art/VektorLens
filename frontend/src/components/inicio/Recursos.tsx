"use client";
import Image from "next/image";
import { Foto } from "@/components/base/Foto";
import { useEffect, useRef, useState } from "react";
import { semMovimento } from "@/components/base/Rolagem";

const R = [
  { t: "Som que só você ouve", d: "Alto-falantes nas hastes apontam para a orelha e deixam o ouvido livre. Música, ligações e a rua, tudo ao mesmo tempo.", f: "som", alt: "Eixo visto de cima sobre areia em ondas" },
  { t: "Pergunte em voz alta", d: "Um toque na haste e você fala. A resposta vem no ouvido, sem tirar nada do bolso.", f: "voz", alt: "Azimute em luz baixa sobre fundo petróleo" },
  { t: "Lentes para cada luz", d: "Transparente, filtro de luz azul, fotossensível, degradê ou solar. Todas aceitam grau.", f: "lentes", alt: "Cinco lentes em fila, da clara à escura" },
  { t: "O que é seu fica com você", d: "Não há câmera na armação. O microfone só escuta depois do toque na haste.", f: "privado", alt: "Nadir meio encoberto por um vidro fosco" },
];
const TEMPO = 6000;

export function Recursos() {
  const r = useRef<HTMLElement>(null), barra = useRef<HTMLElement>(null);
  const [k, setK] = useState(0), kRef = useRef(0), t0 = useRef(0), dentro = useRef(false), foco = useRef(false);
  const vai = (i: number) => { kRef.current = i; t0.current = 0; setK(i); };
  useEffect(() => {
    if (semMovimento()) return;
    let id = 0, antes = 0, visto = 0;
    const f = (t: number) => {
      if (!dentro.current) return;
      id = requestAnimationFrame(f); const d = Math.min(60, t - antes); antes = t;
      if (!foco.current) t0.current += d;
      const p = Math.min(1, t0.current / TEMPO); visto += (p - visto) * (p < visto ? .16 : 1); // a barra recua em vez de sumir
      if (barra.current) barra.current.style.transform = `scaleY(${visto})`;
      if (p >= 1) vai((kRef.current + 1) % R.length);
    };
    const io = new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !dentro.current) { dentro.current = true; antes = performance.now(); id = requestAnimationFrame(f); } dentro.current = v; }, { threshold: .3 }); io.observe(r.current!);
    return () => { cancelAnimationFrame(id); io.disconnect(); };
  }, []);
  return (
    <section className="recursos" ref={r}>
      <div className="rec-lista" onPointerEnter={(e) => { if (e.pointerType === "mouse") foco.current = true; }} onPointerLeave={() => { foco.current = false; }} onFocus={() => { foco.current = true; }} onBlur={() => { foco.current = false; }}>
        <i className="rec-linha" aria-hidden><i ref={barra} /></i>
        <h2>O que cabe numa armação</h2>
        <ul>{R.map((x, i) => (
          <li key={x.f} className={i === k ? "sim" : ""}>
            <h3><button aria-expanded={i === k} aria-controls={`rec-${x.f}`} onClick={() => vai(i)}>{x.t}</button></h3>
            <div id={`rec-${x.f}`} className="rec-texto" inert={i !== k}><p>{x.d}</p></div>
          </li>))}</ul>
      </div>
      <div className="rec-minis" aria-hidden>{R.map((x, i) => <button tabIndex={-1} key={x.f} className={i === k ? "sim" : ""} onClick={() => vai(i)}><Image src={`/fotos/recurso-${x.f}.jpg`} alt="" width={78} height={100} sizes="39px" /></button>)}</div>
      <div className="rec-midia">{R.map((x, i) => <div key={x.f} className={i === k ? "sim" : ""}><Foto src={`/fotos/recurso-${x.f}.jpg`} alt={i === k ? x.alt : ""} fill sizes="(max-width:900px) 100vw, 50vw" /></div>)}</div>
    </section>
  );
}
