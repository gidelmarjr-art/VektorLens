"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { useRef, useState, type FormEvent } from "react";
import { RECEITAS, reais } from "@/lib/catalogo/catalogo";
import { useLoja } from "./Loja";
import { ListaItens } from "./Carrinho";

export function Pedido() {
  const { itens, total, pronto, esvaziar } = useLoja();
  const chave = useRef<string>(undefined);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<{ protocolo: string; total_centavos: number } | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    chave.current ??= crypto.randomUUID(); // mesma chave em reenvios: nunca vira dois pedidos
    setEnviando(true); setErro("");
    try {
      const r = await fetch("/api/pedidos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chave_envio: chave.current, cliente_nome: f.get("nome"), cliente_contato: f.get("contato"), cidade: f.get("cidade"), receita: f.get("receita"), itens }) });
      const d = await r.json();
      if (!r.ok) { setErro(d.erro); if (r.status !== 429) chave.current = undefined; return; }
      setFeito(d); esvaziar(); scrollTo(0, 0);
    } catch { setErro("Sem conexão. Seu carrinho continua guardado, tente de novo."); }
    finally { setEnviando(false); }
  }

  if (feito) return (
    <div className="feito grande" role="status">
      <h1>Pedido recebido</h1><p className="protocolo">{feito.protocolo}</p>
      <p>Total de {reais(feito.total_centavos)}. Nada foi cobrado ainda: conferimos a receita com você e só então enviamos a forma de pagamento pelo contato informado.</p>
      <Ligacao className="botao cheio" href={`/protocolo?c=${feito.protocolo}`}>Acompanhar</Ligacao>
    </div>
  );
  if (!pronto) return <><h1>Fechar pedido</h1><p className="carregando">Abrindo o carrinho</p></>;
  if (!itens.length) return <><h1>Fechar pedido</h1><div className="vazio"><p>Seu carrinho está vazio.</p><Ligacao className="botao cheio" href="/colecao">Ver os quinze modelos</Ligacao></div></>;
  return (
    <>
      <h1>Fechar pedido</h1>
      <div className="pedido">
        <form className="form" onSubmit={enviar}>
          <fieldset><legend>Grau</legend>
            <div className="opcoes">{Object.entries(RECEITAS).map(([k, t], i) => <label key={k}><input type="radio" name="receita" value={k} defaultChecked={i === 0} /><span><strong>{t}</strong></span></label>)}</div>
          </fieldset>
          <label className="campo"><span>Nome</span><input name="nome" required minLength={2} maxLength={80} autoComplete="name" /></label>
          <label className="campo"><span>E-mail ou telefone com DDD</span><input name="contato" required minLength={5} maxLength={120} autoComplete="email" /></label>
          <label className="campo"><span>Cidade</span><input name="cidade" required minLength={2} maxLength={80} autoComplete="address-level2" /></label>
          <p className="erro" role="alert">{erro}</p>
          <button className="botao cheio" disabled={enviando || total === null}>{enviando ? "Enviando" : `Enviar pedido${total === null ? "" : `, ${reais(total)}`}`}</button>
          <p className="nota">Nada é cobrado agora. Conferimos a receita com você antes de enviar a forma de pagamento. Veja <Ligacao href="/privacidade">o que guardamos</Ligacao>.</p>
        </form>
        <aside><h2>Seu carrinho</h2><ListaItens /><p className="soma-linha"><span>Total</span><strong>{total === null ? "Indisponível agora" : reais(total)}</strong></p></aside>
      </div>
    </>
  );
}
