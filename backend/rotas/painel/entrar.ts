import { NextResponse } from "next/server";
import { z } from "zod";
import { abrirSessao, auditar, Falha, lerJson, limitar, rota, senhaConfere } from "../../seguranca/seguranca";

export const POST = rota(async (req) => {
  await limitar(req, "entrar", 6, 900);
  await limitar(req, "entrar-total", 60, 900, "todos"); // teto geral, caso o IP seja forjado
  const v = z.strictObject({ senha: z.string().min(1).max(200) }).safeParse(await lerJson(req, 1024));
  if (!v.success || !senhaConfere(v.data.senha)) { await auditar("painel_senha_errada", req); throw new Falha(401, "Senha incorreta."); }
  await abrirSessao();
  await auditar("painel_entrou", req);
  return NextResponse.json({ ok: true });
});
