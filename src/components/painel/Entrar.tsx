"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
export function Entrar() {
  const rota = useRouter(), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const senha = new FormData(e.currentTarget).get("senha"); setIndo(true); setErro("");
    try {
      const r = await fetch("/api/painel/entrar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ senha }) });
      if (r.ok) { rota.replace("/painel"); rota.refresh(); return; }
      setErro((await r.json()).erro);
    } catch { setErro("Sem conexão. Tente de novo."); }
    setIndo(false);
  }
  return (
    <form className="form curto" onSubmit={enviar}>
      <label className="campo"><span>Senha</span><input name="senha" type="password" required maxLength={200} autoComplete="current-password" /></label>
      <p className="erro" role="alert">{erro}</p><button className="botao cheio" disabled={indo}>{indo ? "Entrando" : "Entrar"}</button>
    </form>
  );
}
