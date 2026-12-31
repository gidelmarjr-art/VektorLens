"use client";
import { useCallback, useEffect, useState } from "react";
import { RECEITAS, reais } from "@/lib/catalogo/catalogo";
import { quando } from "./Agendar";

type R = { protocolo: string; status: string } & (
  | { tipo: "agendamento"; inicio_em: string; servico: string; especialista: string; modelo: string | null }
  | { tipo: "pedido"; criado_em: string; total_centavos: number; receita: keyof typeof RECEITAS; itens: { modelo: string; cor: string; lente: string; quantidade: number }[] });
const ETAPAS = {
  agendamento: [["pendente", "Reservado"], ["confirmado", "Confirmado"], ["concluido", "Atendido"]],
  pedido: [["recebido", "Recebido"], ["em_producao", "Em produção"], ["enviado", "Enviado"], ["entregue", "Entregue"]],
} as const;
const arruma = (v: string) => { const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11); return [s.slice(0, 1), s.slice(1, 6), s.slice(6)].filter(Boolean).join("-"); };

export function Consulta({ inicial }: { inicial: string }) {
  const [cod, setCod] = useState(arruma(inicial));
  const [r, setR] = useState<R | null>(null);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState(false);
  const consultar = useCallback(async (c: string) => {
    setBusca(true); setErro(""); setR(null);
    try {
      const x = await fetch(`/api/protocolo/${encodeURIComponent(c)}`), d = await x.json();
      if (x.ok) setR(d); else setErro(d.erro);
    } catch { setErro("Sem conexão. Tente de novo."); }
    finally { setBusca(false); }
  }, []);
  useEffect(() => { if (inicial) consultar(arruma(inicial)); }, [inicial, consultar]);
  const etapas = r ? ETAPAS[r.tipo] : [], em = r ? etapas.findIndex(([k]) => k === r.status) : -1;
  return (
    <>
      <h1>Consultar protocolo</h1>
      <form className="consulta" onSubmit={(e) => { e.preventDefault(); consultar(cod); }}>
        <label className="campo"><span>Código do pedido ou do agendamento</span><input value={cod} onChange={(e) => setCod(arruma(e.target.value))} placeholder="P-XXXXX-XXXXX" autoComplete="off" spellCheck={false} required /></label>
        <button className="botao cheio" disabled={busca}>{busca ? "Buscando" : "Consultar"}</button>
      </form>
      <p className="erro" role="alert">{erro}</p>
      {r && (
        <section className="andamento" aria-live="polite">
          {r.status === "cancelado" ? <p className="cancelado">{r.tipo === "pedido" ? "Este pedido foi cancelado." : "Este agendamento foi cancelado."}</p> :
            <ol>{etapas.map(([k, t], i) => <li key={k} className={i <= em ? "sim" : ""} aria-current={i === em ? "step" : undefined}>{t}</li>)}</ol>}
          {r.tipo === "agendamento" ? (
            <dl><div><dt>Quando</dt><dd>{quando(r.inicio_em)}</dd></div><div><dt>Serviço</dt><dd>{r.servico}</dd></div><div><dt>Especialista</dt><dd>{r.especialista}</dd></div>{r.modelo && <div><dt>Modelo para provar</dt><dd>{r.modelo}</dd></div>}</dl>
          ) : (
            <dl>{r.itens.map((i, k) => <div key={k}><dt>{i.quantidade} × {i.modelo}</dt><dd>Lente {i.lente.toLowerCase()}</dd></div>)}<div><dt>Grau</dt><dd>{RECEITAS[r.receita]}</dd></div><div><dt>Total</dt><dd>{reais(r.total_centavos)}</dd></div></dl>
          )}
        </section>
      )}
    </>
  );
}
