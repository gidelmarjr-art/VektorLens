"use client";
import Image from "next/image";
import { Ligacao } from "@/components/base/Ligacao";
import { useRef } from "react";
import { CORES, foto, LENTES, modeloDe, reais } from "@/lib/catalogo/catalogo";
import { useLoja } from "./Loja";
import { Gaveta } from "@/components/base/Gaveta";
import { semMovimento } from "@/components/base/Rolagem";

export function ListaItens({ editar = true }: { editar?: boolean }) {
  const { itens, mudar, preco } = useLoja();
  const lista = useRef<HTMLUListElement>(null);
  const tirar = (k: number) => {
    const li = lista.current?.children[k] as HTMLElement | undefined;
    if (!li || semMovimento()) return mudar(k, 0);
    if (li.dataset.sai) return; li.dataset.sai = "1"; li.style.overflow = "hidden";
    li.animate([{ height: `${li.offsetHeight}px`, opacity: 1 }, { opacity: 0, offset: .45 }, { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.65,0,.35,1)" }).finished.then(() => mudar(k, 0), () => mudar(k, 0));
  };
  return (
    <ul className="itens" ref={lista}>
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
                  <button aria-label={`Tirar um ${m.nome}`} onClick={() => (i.quantidade > 1 ? mudar(k, i.quantidade - 1) : tirar(k))}>−</button>
                  <output aria-live="polite">{i.quantidade}</output>
                  <button aria-label={`Mais um ${m.nome}`} disabled={i.quantidade >= 5} onClick={() => mudar(k, i.quantidade + 1)}>+</button>
                  <button className="tirar" onClick={() => tirar(k)}>Remover</button>
                </div>
              ) : <span>Quantidade: {i.quantidade}</span>}
            </div>
            <span key={i.quantidade} className="valor vira">{p === null ? "Indisponível" : reais(p * i.quantidade)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Carrinho() {
  const { itens, total, painel, abrir } = useLoja();
  return (
    <Gaveta nome="carrinho" aberta={painel === "carrinho"} fechar={() => abrir(null)} titulo="Carrinho">
      {itens.length === 0 ? (
        <div className="vazio">
          <p>Seu carrinho está vazio.</p>
          <Ligacao className="botao" href="/colecao" onClick={() => abrir(null)}>Ver os quinze modelos</Ligacao>
        </div>
      ) : (
        <>
          <ListaItens />
          <footer className="soma">
            <p><span>Total</span><strong key={total} className="vira">{total === null ? "Indisponível agora" : reais(total)}</strong></p>
            <Ligacao className="botao cheio" href="/pedido" onClick={() => abrir(null)}>Fechar pedido</Ligacao>
          </footer>
        </>
      )}
    </Gaveta>
  );
}
