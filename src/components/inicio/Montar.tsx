"use client";
import { useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Cena } from "@/lib/cena3d";
import { semMovimento } from "../Rolagem";
import { Montador } from "../Montador";

export function Montar() {
  const r = useRef<HTMLElement>(null), c = useRef<Cena | null>(null), p = useRef(0);
  useGSAP(() => {
    if (semMovimento()) { p.current = 1; c.current?.chegada(1); return; }
    // visto de cima quando entra, de frente quando assenta
    ScrollTrigger.create({ trigger: ".palco", start: "top bottom", end: "center 52%", scrub: true, onUpdate: (s) => { const t = s.progress; p.current = 1 - (1 - t) ** 2; c.current?.chegada(p.current); }, onRefresh: (s) => { p.current = 1 - (1 - s.progress) ** 2; c.current?.chegada(p.current); } });
  }, { scope: r });
  return (
    <section className="montar" id="montar" ref={r}>
      <header className="titulo"><h2>Escolha a forma.<br />Ajuste a luz.</h2><p>Dez armações, cinco lentes, com ou sem grau.</p></header>
      <Montador cenaRef={(x) => { c.current = x; x?.chegada(p.current); }} />
    </section>
  );
}
