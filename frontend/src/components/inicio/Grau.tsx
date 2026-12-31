"use client";
import { useLoja } from "@/components/compra/Loja";
import { Foto } from "@/components/base/Foto";
import { Palavras, Revela } from "@/components/base/Revela";
export function Grau() {
  const { abrir } = useLoja();
  return (
    <section className="grau">
      <Foto src="/fotos/receita.jpg" alt="Armação tartaruga diante de uma carta de letras que só fica nítida através das lentes" fill sizes="100vw" />
      <Revela><h2><Palavras t="O seu grau, em qualquer modelo" /></h2><p className="sobe">Envie a receita depois ou meça com a gente.</p><button className="risco sobe" onClick={() => abrir("receita")}>Como funciona</button></Revela>
    </section>
  );
}
