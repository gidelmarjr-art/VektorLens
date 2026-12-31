"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { semMovimento } from "../Rolagem";
import { Silhueta } from "../Marca";
import { gravacao, modeloDe } from "@/lib/catalogo";

const E = [
  { slug: "tangente", t: "Uma linha só, da ponte à têmpora.", d: "A haste do Tangente nasce no ponto mais alto da frente. O olho segue o traço e não encontra emenda.", alt: "Tangente vinho sobre blocos vermelhos" },
  { slug: "nadir", t: "Vinte e oito milímetros bastam.", d: "O Nadir fica baixo e deixa as sobrancelhas de fora. É a lente mais baixa da coleção.", alt: "Nadir osso sobre blocos amarelos" },
];
export function Editorial() {
  const r = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (semMovimento()) return;
    // sai de baixo da seção anterior, com a sombra se desfazendo
    gsap.fromTo(".ed-dentro", { yPercent: -28 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: r.current, start: "top bottom", end: "top top", scrub: true } });
    gsap.fromTo(".ed-sombra", { opacity: .16 }, { opacity: 0, ease: "none", scrollTrigger: { trigger: r.current, start: "top bottom", end: "top 10%", scrub: true } });
    gsap.utils.toArray<HTMLElement>(".ed").forEach((el) => gsap.fromTo(el.querySelector("img"), { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } }));
  }, { scope: r });
  return (
    <section className="editorial" ref={r}><div className="ed-dentro">
      {E.map((e, i) => { const m = modeloDe(e.slug)!; return (
        <article className={`ed ${i ? "inverso" : ""}`} key={e.slug}>
          <div className="ed-foto"><Image src={`/fotos/editorial-${e.slug}.jpg`} alt={e.alt} fill sizes="(max-width:900px) 100vw, 50vw" /></div>
          <div className="ed-texto"><Silhueta d={m.silhueta} /><div><h2>{e.t}</h2><p>{e.d}</p></div><Link className="risco" href={`/modelo/${e.slug}`}>{m.nome}, {gravacao(m)}</Link></div>
        </article>); })}
      <div className="ed-sombra" />
    </div></section>
  );
}
