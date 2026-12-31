"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { preso, semMovimento } from "@/components/base/Rolagem";
import { Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";
import { Silhueta } from "@/components/base/Marca";
import { gravacao, modeloDe } from "@/lib/catalogo/catalogo";

const E = [
  { slug: "tangente", t: "Uma linha só, da ponte à têmpora.", d: "A haste do Tangente nasce no ponto mais alto da frente. O olho segue o traço e não encontra emenda.", alt: "Tangente vinho sobre blocos vermelhos" },
  { slug: "nadir", t: "Vinte e oito milímetros bastam.", d: "O Nadir fica baixo e deixa as sobrancelhas de fora. É a lente mais baixa da coleção.", alt: "Nadir osso sobre blocos amarelos" },
];
export function Editorial() {
  const r = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (semMovimento()) return;
    // sai de baixo da seção anterior, com a sombra se desfazendo
    gsap.fromTo(".ed-dentro", { yPercent: -28 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: r.current, start: "top bottom", end: "top top", scrub: preso() } });
    gsap.fromTo(".ed-sombra", { opacity: .16 }, { opacity: 0, ease: "none", scrollTrigger: { trigger: r.current, start: "top bottom", end: "top 10%", scrub: preso() } });
    gsap.utils.toArray<HTMLElement>(".ed").forEach((el) => gsap.fromTo(el.querySelector("img"), { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: preso() } }));
  }, { scope: r });
  return (
    <section className="editorial" ref={r}><div className="ed-dentro">
      {E.map((e, i) => { const m = modeloDe(e.slug)!; return (
        <article className={`ed ${i ? "inverso" : ""}`} key={e.slug}>
          <div className="ed-foto"><Foto src={`/fotos/editorial-${e.slug}.jpg`} alt={e.alt} fill sizes="(max-width:900px) 100vw, 50vw" /></div>
          <div className="ed-texto"><Silhueta d={m.silhueta} /><Revela><h2><Palavras t={e.t} /></h2><p className="sobe">{e.d}</p></Revela><Ligacao className="risco" href={`/modelo/${e.slug}`}>{m.nome}, {gravacao(m)}</Ligacao></div>
        </article>); })}
      <div className="ed-sombra" />
    </div></section>
  );
}
