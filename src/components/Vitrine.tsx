"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CORES, foto, gravacao, MODELOS, reais, type Modelo } from "@/lib/catalogo";
import { CAPA, CORES_DE } from "@/lib/capa";
import { useLoja } from "./Loja";

export type Uso = "grau" | "solar";

export function Peca({ m, uso, prioridade }: { m: Modelo; uso: Uso; prioridade?: boolean }) {
  const { preco } = useLoja();
  const [cor, setCor] = useState(CAPA[m.slug]);
  const capa = CAPA[m.slug], v = preco(m.slug, uso === "solar" ? "solar" : "transparente");
  // perfil e solar foram fotografados na cor de capa
  const frente = uso === "solar" && cor === capa ? foto(m.slug, capa, "solar") : foto(m.slug, cor, "frente");
  return (
    <article className="peca">
      <Link href={`/modelo/${m.slug}`} className="peca-foto" aria-label={`${m.nome}, ${m.linha.toLowerCase()}`}>
        <Image src={frente} alt={`${m.nome} em ${CORES[cor].nome.toLowerCase()}`} width={900} height={900} sizes="(max-width:700px) 50vw, 33vw" loading={prioridade ? "eager" : "lazy"} />
        {cor === capa && <Image className="verso" src={foto(m.slug, capa, "perfil")} alt="" width={900} height={900} sizes="(max-width:700px) 50vw, 33vw" />}
      </Link>
      <div className="peca-leg">
        <h3><Link href={`/modelo/${m.slug}`}>{m.nome}</Link> <small>{gravacao(m)}</small></h3>
        <p>{v === null ? "" : reais(v)}</p>
        <span>{m.linha}</span>
        <div className="bolas" role="radiogroup" aria-label={`Cor do ${m.nome}`}>
          {CORES_DE[m.slug].map((c) => <button key={c} role="radio" aria-checked={c === cor} aria-label={CORES[c].nome} style={{ background: CORES[c].hex }} onClick={() => setCor(c)} />)}
        </div>
      </div>
    </article>
  );
}

export function Vitrine({ inicial = "grau", titulo, nivel = 2 }: { inicial?: Uso; titulo: string; nivel?: 1 | 2 }) {
  const [uso, setUso] = useState<Uso>(inicial);
  const { provar } = useLoja();
  const T = `h${nivel}` as "h1" | "h2";
  return (
    <section className="vitrine" id="colecao">
      <header>
        <T>{titulo}</T>
        <div className="troca" role="radiogroup" aria-label="Uso">
          {(["grau", "solar"] as const).map((u) => <button key={u} className="risco" role="radio" aria-checked={uso === u} onClick={() => setUso(u)}>{u === "grau" ? "De grau" : "Solares"}</button>)}
        </div>
      </header>
      <div className="grade">
        {MODELOS.map((m, i) => <Peca key={m.slug} m={m} uso={uso} prioridade={nivel === 1 && i < 3} />)}
        <button className="peca-larga" onClick={() => provar(null)}>
          <i><Image src="/fotos/colecao.jpg" alt="Os dez modelos abertos, vistos de cima" fill sizes="(max-width:700px) 100vw, 66vw" /></i>
          <span><strong>Na dúvida entre dois?</strong><u>Prove até cinco numa visita</u></span>
        </button>
      </div>
    </section>
  );
}
