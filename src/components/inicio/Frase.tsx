"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { semMovimento } from "../Rolagem";
import { Cruz, Silhueta } from "../Marca";
import { CORES, foto, LENTES, MODELOS, ORDEM_LENTES } from "@/lib/catalogo";
import { CAPA } from "@/lib/capa";

type P = string | { t: string; k: "material" | "lente" | "forma" } | "cruz" | "oculos";
const TEXTO: P[] = ["A", "VektorLens", "cruz", "põe", "som,", "voz", "e", "tradução", "dentro", "de", "uma", "armação", "bonita", "por", "si.", "Você", "decide", "o", { t: "material", k: "material" }, "a", { t: "lente", k: "lente" }, "com", "ou", "sem", "grau,", "e", "a", "oculos", { t: "forma", k: "forma" }, "que", "combina", "com", "você."];

export function Frase() {
  const r = useRef<HTMLElement>(null);
  const [ativo, setAtivo] = useState<string | null>(null);
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((v) => (v + 1) % MODELOS.length), 700); return () => clearInterval(t); }, []);
  useGSAP(() => {
    if (semMovimento()) return;
    // cada palavra acende de .15 para 1 ao longo de ~1000 px, uma depois da outra
    gsap.set(".frase [data-p]", { opacity: .15 });
    gsap.fromTo(".frase [data-p]", { opacity: .15 }, { opacity: 1, ease: "none", duration: 1, stagger: { each: .75 }, scrollTrigger: { trigger: r.current, start: "top 34%", end: () => "+=" + innerHeight * 1.11, invalidateOnRefresh: true, scrub: true } });
  }, { scope: r });
  return (
    <section className="frase-sec" ref={r}>
      <div className="frase-fixa">
        <p className={`frase ${ativo ? "com-foco" : ""}`}>
          {TEXTO.map((p, k) => {
            if (p === "cruz") return <span key={k} data-p className="icone gira"><Cruz /></span>;
            if (p === "oculos") return <span key={k} data-p className="icone largo"><Silhueta d={MODELOS[i].silhueta} /></span>;
            if (typeof p === "string") return <span key={k} data-p>{p} </span>;
            return (
              <span key={k} data-p className={`chave ${ativo === p.k ? "foco" : ""}`}>
                <button aria-expanded={ativo === p.k} onPointerEnter={(e) => e.pointerType === "mouse" && setAtivo(p.k)} onPointerLeave={(e) => e.pointerType === "mouse" && setAtivo(null)} onFocus={() => setAtivo(p.k)} onBlur={() => setAtivo(null)}>{p.t}</button>{p.k === "material" ? ", " : " "}
                <span className="balao" aria-hidden={ativo !== p.k}>
                  {p.k === "material" && ["preto", "tartaruga", "petroleo", "ambar", "ouro"].map((c) => <i key={c} style={{ background: CORES[c].hex }} />)}
                  {p.k === "lente" && ORDEM_LENTES.map((l) => <i key={l} style={{ background: LENTES[l].fundo }} />)}
                  {p.k === "forma" && [0, 2, 3].map((m) => <Silhueta key={m} d={MODELOS[m].silhueta} />)}
                </span>
              </span>
            );
          })}
        </p>
      </div>
      <div className="mini-trilho">
        <Link href="/colecao" className="mini">
          <span className="mini-fotos">{MODELOS.map((m, k) => <Image key={m.slug} className={k === i ? "sim" : ""} src={foto(m.slug, CAPA[m.slug], "perfil")} alt="" width={548} height={308} sizes="274px" />)}</span>
          <span className="mini-leg">Ver a coleção <small>10 modelos</small></span>
        </Link>
      </div>
    </section>
  );
}
