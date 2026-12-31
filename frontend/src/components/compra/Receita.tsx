"use client";
import { useLoja } from "./Loja";
import { Gaveta } from "@/components/base/Gaveta";

const PASSOS = [
  ["Diga como está sua receita", "No fechamento você escolhe: sem grau, enviar depois ou medir na calibração."],
  ["Escolha a lente", "Transparente, filtro de luz azul, fotossensível, degradê ou solar. Todas aceitam grau."],
  ["Conferimos com você", "Um especialista confere a receita e as medidas do rosto antes de a lente ser cortada."],
  ["Cortamos para a armação", "Cada modelo tem seu próprio contorno, então a lente é feita para o seu par."],
  ["Você prova e ajustamos", "Hastes e plaquetas são acertadas no rosto. Se algo incomodar, volte para um reajuste."],
];
export function Receita() {
  const { painel, abrir, provar } = useLoja();
  return (
    <Gaveta nome="receita" aberta={painel === "receita"} fechar={() => abrir(null)} titulo="Seu grau, passo a passo">
      <ol className="passos">{PASSOS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      <button className="botao cheio" onClick={() => provar(null)}>Agendar calibração</button>
    </Gaveta>
  );
}
