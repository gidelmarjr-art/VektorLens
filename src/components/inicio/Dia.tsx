"use client";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { semMovimento } from "../Rolagem";
import { Cruz } from "../Marca";

const CENAS = [
  { h: "07:10", q: "O que eu tenho hoje?", a: "Duas reuniões antes do almoço e chuva às cinco. Leve o casaco.", alt: "Meridiano âmbar sobre livros, com a luz da persiana" },
  { h: "09:40", q: "Anota isso para a apresentação.", a: "Anotado, logo abaixo da ideia de ontem.", alt: "Eixo preto sobre folhas de papel numa mesa de concreto" },
  { h: "12:30", q: "Falta muito para chegar?", a: "Oito minutos a pé. Vire à direita depois da banca.", alt: "Ápice solar num degrau terracota ao meio-dia" },
  { h: "15:20", q: "O que ela acabou de dizer?", a: "“Fechamos na sexta.” Traduzido do japonês.", alt: "Prisma dourado ao lado de copos de água" },
  { h: "18:05", q: "Toca o disco de ontem.", a: "Voltando da quarta faixa, volume baixo.", alt: "Zênite dourado sob a luz do fim da tarde" },
  { h: "21:45", q: "Guarda o que ficou pendente.", a: "Três itens guardados. Eu lembro você amanhã às sete.", alt: "Órbita tartaruga sobre uma mesa escura à noite" },
];
const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m) % 60).padStart(2, "0")}`;

export function Dia() {
  const r = useRef<HTMLElement>(null);
  const [k, setK] = useState(0);
  const kRef = useRef(0);
  const relogio = useRef({ m: 0 });
  const travado = useRef(false), fila = useRef<number | null>(null), abertura = useRef<gsap.core.Timeline | null>(null);
  const segue = () => { travado.current = false; const f = fila.current; fila.current = null; if (f !== null) vaiRef.current(f); };

  const vaiRef = useRef<(n: number) => void>(() => {});

  const { contextSafe } = useGSAP(() => {
    const hora = r.current!.querySelector(".dia-hora")!;
    if (semMovimento()) { r.current!.classList.add("aberto"); return; }
    gsap.set(".dia-foto:first-child", { clipPath: "inset(50% 50% 50% 50%)" });
    const a = r.current!.getBoundingClientRect(), b = hora.getBoundingClientRect();
    gsap.set(hora, { opacity: 0, y: a.top + a.height / 2 - b.top - b.height / 2 });
    gsap.set(".dia-fala .pal, .dia-fala svg", { opacity: 0 }); gsap.set(".dia-baixo, .dia-seta", { opacity: 0 });
    ScrollTrigger.create({
      trigger: r.current, start: "top 58%", once: true,
      onEnter: () => {
        const tl = gsap.timeline({ onComplete: () => { r.current?.classList.add("aberto"); abertura.current = null; segue(); } });
        abertura.current = tl; travado.current = true;
        tl.fromTo(".dia-num", { opacity: 0 }, { opacity: 1, duration: .5, stagger: .05, ease: "none" }, 0)
          .fromTo(".dia-hora", { opacity: 0 }, { opacity: 1, duration: .4 }, .1)
          .to(relogio.current, { m: min(CENAS[0].h), duration: 1.3, ease: "power3.inOut", onUpdate: () => { hora.textContent = fmt(relogio.current.m); } }, .1)
          .to(".dia-num", { opacity: 0, duration: .4, ease: "none" }, 1.35)
          .to(".dia-foto:first-child", { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "expo.inOut" }, 1.05)
          .fromTo(".dia-foto:first-child img", { scale: 1.18 }, { scale: 1, duration: 1.4, ease: "power3.out" }, 1.3)
          .to(".dia-hora", { y: 0, duration: .9, ease: "power3.inOut" }, 1.2)
          .to(".dia-fala svg", { opacity: 1, duration: .4, ease: "none" }, 2.2)
          .to(".dia-fala.sim .pal", { opacity: 1, duration: .45, stagger: .045, ease: "none" }, 1.95)
          .to(".dia-baixo, .dia-seta", { opacity: 1, duration: .5 }, 2.2);
      },
    });
  }, { scope: r });

  const vai = useCallback((n: number) => contextSafe(() => {
    const de = kRef.current; n = (n + CENAS.length) % CENAS.length;
    if (travado.current) { fila.current = n; abertura.current?.timeScale(2.4); return; } // clique no meio de um movimento: guarda e segue ao terminar
    if (n === de) return;
    const el = r.current!, fotos = el.querySelectorAll<HTMLElement>(".dia-foto"), falas = el.querySelectorAll<HTMLElement>(".dia-fala"), hora = el.querySelector(".dia-hora")!;
    kRef.current = n; setK(n);
    if (semMovimento()) { hora.textContent = CENAS[n].h; return; }
    travado.current = true;
    const lado = n > de ? 1 : -1;
    gsap.set(fotos[n], { zIndex: 3, clipPath: lado > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" }); gsap.set(fotos[de], { zIndex: 2 });
    gsap.set(falas[n].querySelectorAll(".pal"), { opacity: 0 });
    gsap.timeline({ onComplete: () => { gsap.set(fotos[de], { zIndex: 0 }); gsap.set(fotos[n], { zIndex: 1 }); segue(); } })
      .to(fotos[n], { clipPath: "inset(0% 0% 0% 0%)", duration: .95, ease: "expo.inOut" }, 0)
      .fromTo(fotos[n].querySelector("img"), { xPercent: 9 * lado, scale: 1.12 }, { xPercent: 0, scale: 1, duration: 1.05, ease: "expo.inOut" }, 0)
      .to(relogio.current, { m: min(CENAS[n].h), duration: .95, ease: "power3.inOut", onUpdate: () => { hora.textContent = fmt(relogio.current.m); } }, 0)
      .to(falas[n].querySelectorAll(".pal"), { opacity: 1, duration: .4, stagger: .035, ease: "none" }, .5);
  })(), [contextSafe]);
  vaiRef.current = vai;

  const pal = (t: string) => t.split(" ").map((p, i) => <span className="pal" key={i}>{p} </span>);
  return (
    <section className="dia" ref={r} aria-roledescription="carrossel" aria-label="Um dia com VektorLens"
      onKeyDown={(e) => { if (e.key === "ArrowRight") vai(kRef.current + 1); if (e.key === "ArrowLeft") vai(kRef.current - 1); }}>
      <div className="dia-fotos">{CENAS.map((c, i) => <div key={c.h} className={`dia-foto ${i === k ? "sim" : ""}`}><Image src={`/fotos/dia-${i + 1}.jpg`} alt={i === k ? c.alt : ""} fill sizes="100vw" loading={i ? "lazy" : "eager"} /></div>)}</div>
      <div className="dia-sombra" />
      <h2>Um dia com VektorLens</h2>
      <ol className="dia-relogio" aria-hidden>{[...Array(12)].map((_, i) => <li key={i} className="dia-num" style={{ "--a": `${i * 30}deg` } as React.CSSProperties}><span>{String(i).padStart(2, "0")}</span></li>)}</ol>
      <div className="dia-centro">
        <p className="dia-hora">07:10</p>
        <div className="dia-falas" aria-live="polite">{CENAS.map((c, i) => <div key={c.h} className={`dia-fala ${i === k ? "sim" : ""}`} aria-hidden={i !== k}><p className="q">{pal(c.q)}</p><Cruz /><p className="a">{pal(c.a)}</p></div>)}</div>
      </div>
      <button className="dia-seta ant" aria-label="Momento anterior" onClick={() => vai(k - 1)}>‹</button>
      <button className="dia-seta pro" aria-label="Próximo momento" onClick={() => vai(k + 1)}>›</button>
      <div className="dia-baixo">{CENAS.map((c, i) => <button key={c.h} aria-label={`Ir para ${c.h}`} aria-current={i === k} onClick={() => vai(i)}><Image src={`/fotos/dia-${i + 1}.jpg`} alt="" width={150} height={94} sizes="75px" /></button>)}</div>
    </section>
  );
}
