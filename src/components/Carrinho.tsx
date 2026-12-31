"use client";
import Image from "next/image";
import Link from "next/link";
import { CORES, foto, LENTES, modeloDe, reais } from "@/lib/catalogo";
import { useLoja } from "./Loja";
import { Gaveta } from "./Gaveta";

export function ListaItens({ editar = true }: { editar?: boolean }) {
  const { itens, mudar, preco } = useLoja();
  return (
    <ul className="itens">
      {itens.map((i, k) => {
        const m = modeloDe(i.modelo)!, p = preco(i.modelo, i.lente);
        return (
          <li key={i.modelo + i.cor + i.lente}>
            <Image src={foto(i.modelo, i.cor, "frente")} alt="" width={200} height={200} sizes="96px" />
            <div>
              <strong>{m.nome}</strong>
              <span>{CORES[i.cor]?.nome}</span><span>Lente {LENTES[i.lente].nome.toLowerCase()}</span>
              {editar ? (
                <div className="qtd">
                  <button aria-label={`Tirar um ${m.nome}`} onClick={() => mudar(k, i.quantidade - 1)}>−</button>
                  <output aria-live="polite">{i.quantidade}</output>
                  <button aria-label={`Mais um ${m.nome}`} disabled={i.quantidade >= 5} onClick={() => mudar(k, i.quantidade + 1)}>+</button>
                  <button className="tirar" onClick={() => mudar(k, 0)}>Remover</button>
                </div>
              ) : <span>Quantidade: {i.quantidade}</span>}
            </div>
            <span className="valor">{p === null ? "Indisponível" : reais(p * i.quantidade)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Carrinho() {
  const { itens, total, painel, abrir } = useLoja();
  return (
    <Gaveta aberta={painel === "carrinho"} fechar={() => abrir(null)} titulo="Carrinho">
      {itens.length === 0 ? (
        <div className="vazio">
          <p>Seu carrinho está vazio.</p>
          <Link className="botao" href="/colecao" onClick={() => abrir(null)}>Ver os dez modelos</Link>
        </div>
      ) : (
        <>
          <ListaItens />
          <footer className="soma">
            <p><span>Total</span><strong>{total === null ? "Indisponível agora" : reais(total)}</strong></p>
            <Link className="botao cheio" href="/pedido" onClick={() => abrir(null)}>Fechar pedido</Link>
          </footer>
        </>
      )}
    </Gaveta>
  );
}
