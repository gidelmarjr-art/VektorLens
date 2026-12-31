"use client";
import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { entra, semMovimento } from "@/components/base/Rolagem";
import { Palavras, Revela } from "@/components/base/Revela";

const D = [
  ["Acetato cortado do bloco", "Placa de acetato de celulose, fresada e polida até as arestas pegarem luz.", "acetato", "Canto de uma armação tartaruga"],
  ["Acetato em cima, fio embaixo", "No Azimute, a sobrancelha segura a frente e o aro de metal quase some no rosto.", "dobradica", "Azimute oliva com aro dourado, de perto"],
  ["Haste que some no perfil", "A eletrônica mora na parte larga da haste e afina até a orelha.", "perfil", "Ápice vinho visto de lado"],
  ["Lente sem aro", "No Foco, a lente segura a armação: quatro parafusos e nenhuma moldura.", "lente", "Quina de uma lente octogonal solar"],
];
export function Detalhes() {
  const r = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (semMovimento()) return;
    gsap.utils.toArray<HTMLElement>(".det").forEach((el) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 82%" } });
      entra(tl, el.querySelectorAll(".fio"), { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "power3.inOut" }, 0);
      entra(tl, el.querySelectorAll(".pal > span"), { yPercent: 115 }, { yPercent: 0, duration: .8, ease: "power3.out", stagger: .06 }, .25);
      entra(tl, el.querySelector("p"), { opacity: 0 }, { opacity: 1, duration: .8, ease: "none" }, .4);
      entra(tl, el.querySelector(".det-foto"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power4.inOut" }, .1);
      entra(tl, el.querySelector(".det-foto img"), { scale: 1.16 }, { scale: 1, duration: 1.5, ease: "power3.out" }, .3);
    });
  }, { scope: r });
  return (
    <section className="detalhes" ref={r}>
      <Revela><h2><Palavras t="De perto" /></h2></Revela>
      <ul>{D.map(([t, d, f, alt], k) => (
        <li className="det" key={f}>
          <i className="fio" />{k === D.length - 1 && <i className="fio baixo" />}
          <h3>{t.split(" ").map((p, i) => <span className="pal" key={i}><span>{p}</span>{" "}</span>)}</h3><p>{d}</p>
          <div className="det-foto"><Image src={`/fotos/detalhe-${f}.jpg`} alt={alt} width={700} height={450} sizes="(max-width:700px) 100vw, 273px" /></div>
        </li>))}</ul>
    </section>
  );
}
