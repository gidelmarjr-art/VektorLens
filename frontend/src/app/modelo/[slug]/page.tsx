import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Montador } from "@/components/modelo/Montador";
import { Medidas } from "@/components/modelo/Medidas";
import { Peca } from "@/components/modelo/Vitrine";
import { Passagem } from "@/components/base/Passagem";
import { Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";
import { Rodape } from "@/components/estrutura/Rodape";
import { CORES, foto, gravacao, modeloDe, MODELOS } from "@/lib/catalogo/catalogo";
import { CAPA, CORES_DE } from "@/lib/catalogo/capa";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const m = modeloDe((await params).slug);
  return m ? { title: m.nome, description: `${m.nome}: ${m.linha.toLowerCase()}, em ${m.material.toLowerCase()}. ${m.texto}` } : {};
}

export default async function Modelo({ params }: P) {
  const m = modeloDe((await params).slug);
  if (!m) notFound();
  const k = MODELOS.findIndex((x) => x.slug === m.slug), outros = [1, 2, 3].map((d) => MODELOS[(k + d) % MODELOS.length]), capa = CAPA[m.slug];
  return (
    <Passagem key={m.slug}>
      <main id="conteudo" className="pagina produto">
        <Montador fixo={m.slug}>
          <header className="produto-cabeca"><h1>{m.nome}</h1><p>{m.linha}. {m.material}.</p><small>{gravacao(m)}</small></header>
        </Montador>
        <section className="produto-texto"><Revela><p className="sobe">{m.texto}</p></Revela><Medidas m={m} /></section>
        <section className="produto-fotos">
          <Foto src={foto(m.slug, capa, "perfil")} alt={`${m.nome} de três quartos`} width={1200} height={1200} sizes="(max-width:700px) 100vw, 50vw" />
          <Foto src={foto(m.slug, capa, "solar")} alt={`${m.nome} com lente solar`} width={1200} height={1200} sizes="(max-width:700px) 100vw, 50vw" />
          {CORES_DE[m.slug].map((c) => <figure key={c}><Foto src={foto(m.slug, c, "frente")} alt={`${m.nome} em ${CORES[c].nome.toLowerCase()}`} width={900} height={900} sizes="(max-width:700px) 100vw, 33vw" /><figcaption>{CORES[c].nome}</figcaption></figure>)}
        </section>
        <section className="vitrine"><header><Revela><h2><Palavras t="Outros desenhos" /></h2></Revela></header><div className="grade">{outros.map((o) => <Peca key={o.slug} m={o} uso="grau" />)}</div></section>
      </main>
      <Rodape />
    </Passagem>
  );
}
