"use client";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { preso, semMovimento } from "@/components/base/Rolagem";
import { Foto } from "@/components/base/Foto";

export function Faixa() {
  const r = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (semMovimento()) return;
    const st = { trigger: r.current, start: "top bottom", end: "bottom top", scrub: preso() };
    gsap.fromTo(".faixa-img", { yPercent: -3 }, { yPercent: 3, ease: "none", scrollTrigger: st });
    // o título anda a .3 da velocidade da página, preso à passagem da faixa
    gsap.fromTo(".faixa h2", { y: () => -innerHeight * .7 }, { y: () => innerHeight * .7, ease: "none", scrollTrigger: st });
    gsap.fromTo(".faixa-sombra", { opacity: .7 }, { opacity: 0, ease: "none", scrollTrigger: { trigger: r.current, start: "top bottom", end: "top top", scrub: preso() } });
  }, { scope: r });
  return (
    <section ref={r}><div className="faixa">
      <div className="faixa-img"><Foto src="/fotos/faixa.jpg" alt="Ápice preto sobre couro, com luz quente ao fundo" fill sizes="100vw" /></div>
      <div className="faixa-sombra" />
      <h2>A tela fica no bolso.<br />O mundo fica na frente.</h2>
    </div></section>
  );
}
