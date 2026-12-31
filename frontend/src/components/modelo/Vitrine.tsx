"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { useState, ViewTransition, type CSSProperties } from "react";
import { CORES, foto, gravacao, MODELOS, reais, type Modelo } from "@/lib/catalogo/catalogo";
import { CAPA, CORES_DE } from "@/lib/catalogo/capa";
import { useLoja } from "@/components/compra/Loja";
import { Cruza, Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";

export type Uso = "grau" | "solar";

export function Peca({ m, uso, prioridade, ordem = 0 }: { m: Modelo; uso: Uso; prioridade?: boolean; ordem?: number }) {
  const { preco } = useLoja();
  const [cor, setCor] = useState(CAPA[m.slug]);
  const capa = CAPA[m.slug], v = preco(m.slug, uso === "solar" ? "solar" : "transparente");
  // perfil e solar foram fotografados na cor de capa
  const frente = uso === "solar" && cor === capa ? foto(m.slug, capa, "solar") : foto(m.slug, cor, "frente");
  return (
    <article className="peca">
      <Ligacao href={`/modelo/${m.slug}`} className="peca-foto" aria-label={`${m.nome}, ${m.linha.toLowerCase()}`}>
        <ViewTransition name={`foto-${m.slug}`} share="morfa" default="none"><span className="peca-pilha" style={{ "--o": ordem } as CSSProperties}>
          <Cruza src={frente} alt={`${m.nome} em ${CORES[cor].nome.toLowerCase()}`} width={900} height={900} sizes="(max-width:700px) 50vw, 33vw" loading={prioridade ? "eager" : "lazy"} />
        </span></ViewTransition>
        {cor === capa && <Foto className="verso" src={foto(m.slug, capa, "perfil")} alt="" width={900} height={900} sizes="(max-width:700px) 50vw, 33vw" />}
      </Ligacao>
      <div className="peca-leg">
        <h3><Ligacao href={`/modelo/${m.slug}`}>{m.nome}</Ligacao> <small>{gravacao(m)}</small></h3>
        <p key={v} className="vira">{v === null ? "" : reais(v)}</p>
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
  const [vinha, setVinha] = useState(inicial);
  if (vinha !== inicial) { setVinha(inicial); setUso(inicial); } // o menu troca o uso sem recarregar a grade
  const { provar } = useLoja();
  const T = `h${nivel}` as "h1" | "h2";
  return (
    <section className="vitrine" id="colecao">
      <header>
        <Revela><T><Palavras t={titulo} /></T></Revela>
        <div className="troca" role="radiogroup" aria-label="Uso">
          {(["grau", "solar"] as const).map((u) => <button key={u} className="risco" role="radio" aria-checked={uso === u} onClick={() => setUso(u)}>{u === "grau" ? "De grau" : "Solares"}</button>)}
        </div>
      </header>
      <div className="grade">
        {MODELOS.map((m, i) => <Peca key={m.slug} m={m} uso={uso} ordem={i % 3} prioridade={nivel === 1 && i < 3} />)}
        <button className="peca-larga" onClick={() => provar(null)}>
          <i><Foto src="/fotos/colecao.jpg" alt="Os quinze modelos abertos, vistos de cima" fill sizes="(max-width:900px) 120vw, 100vw" /></i>
          <span><strong>Na dúvida entre dois?</strong><u>Prove até cinco numa visita</u></span>
        </button>
      </div>
    </section>
  );
}
