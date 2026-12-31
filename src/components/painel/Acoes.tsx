"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
const VERBO: Record<string, string> = { confirmado: "Confirmar", concluido: "Concluir", cancelado: "Cancelar", em_producao: "Iniciar produção", enviado: "Marcar enviado", entregue: "Marcar entregue" };

export function Acoes({ tipo, id, opcoes }: { tipo: "agendamentos" | "pedidos"; id: string; opcoes: readonly string[] }) {
  const rota = useRouter(), [indo, setIndo] = useState(""), [erro, setErro] = useState(""), [certeza, setCerteza] = useState(false);
  async function muda(status: string) {
    if (status === "cancelado" && !certeza) { setCerteza(true); return; }
    setIndo(status); setErro("");
    try {
      const r = await fetch(`/api/${tipo}/${id}/status`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
      if (r.status === 401) { rota.replace("/painel/entrar"); return; }
      if (!r.ok) setErro((await r.json()).erro);
      setCerteza(false); rota.refresh();
    } catch { setErro("Sem conexão."); }
    finally { setIndo(""); }
  }
  if (!opcoes.length) return null;
  return (
    <div className="acoes" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setCerteza(false)}>
      {opcoes.map((o) => <button key={o} className={o === "cancelado" ? "perigo" : ""} disabled={!!indo} onClick={() => muda(o)}>{indo === o ? "Salvando" : o === "cancelado" && certeza ? "Confirmar cancelamento" : VERBO[o]}</button>)}
      {erro && <span className="erro" role="alert">{erro}</span>}
    </div>
  );
}
export function Sair() {
  const rota = useRouter();
  return <button className="risco" onClick={async () => { await fetch("/api/painel/sair", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }); rota.replace("/painel/entrar"); rota.refresh(); }}>Sair</button>;
}
