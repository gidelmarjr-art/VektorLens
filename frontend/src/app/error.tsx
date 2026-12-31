"use client";
export default function Erro({ reset }: { reset: () => void }) {
  return <main id="conteudo" className="pagina estreita fora"><h1>Algo falhou</h1><p>O problema é do nosso lado. Seu carrinho continua guardado.</p><button className="botao cheio" onClick={reset}>Tentar de novo</button></main>;
}
