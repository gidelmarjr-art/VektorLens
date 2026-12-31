"use client";
import Image from "next/image";
import { useLoja } from "../Loja";
export function Grau() {
  const { abrir } = useLoja();
  return (
    <section className="grau">
      <Image src="/fotos/receita.jpg" alt="Armação tartaruga diante de uma carta de letras que só fica nítida através das lentes" fill sizes="100vw" />
      <div><h2>O seu grau, em qualquer modelo</h2><p>Envie a receita depois ou meça com a gente.</p><button className="risco" onClick={() => abrir("receita")}>Como funciona</button></div>
    </section>
  );
}
