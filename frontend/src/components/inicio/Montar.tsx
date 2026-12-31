"use client";
import { useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Palco } from "@/lib/visor3d/palco3d";
import { semMovimento } from "@/components/base/Rolagem";
import { Montador } from "@/components/modelo/Montador";
import { Palavras, Revela } from "@/components/base/Revela";

export function Montar() {
  const r = useRef<HTMLElement>(null), c = useRef<Palco | null>(null), p = useRef(0);
  useGSAP(() => {
    if (semMovimento()) { p.current = 1; c.current?.chegada(1); return; }
    // visto de cima quando entra, de frente quando assenta
    ScrollTrigger.create({ trigger: ".palco", start: "top bottom", end: "center 52%", scrub: true, onUpdate: (s) => { const t = s.progress; p.current = 1 - (1 - t) ** 2; c.current?.chegada(p.current); }, onRefresh: (s) => { p.current = 1 - (1 - s.progress) ** 2; c.current?.chegada(p.current); } });
  }, { scope: r });
  return (
    <section className="montar" id="montar" ref={r}>
      <Revela como="header" className="titulo"><h2><Palavras t={"Escolha a forma.\nAjuste a luz."} /></h2><p className="sobe">Quinze armações, cinco lentes, com ou sem grau.</p></Revela>
      <Montador palcoRef={(x) => { c.current = x; x?.chegada(p.current); }} />
    </section>
  );
}
