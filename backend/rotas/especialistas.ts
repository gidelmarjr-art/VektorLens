import { NextResponse } from "next/server";
import { pool } from "../banco/conexao";
import { rota } from "../seguranca/seguranca";

export const GET = rota(async () => {
  const [e, s] = await Promise.all([
    pool.query("SELECT id, nome, especialidade FROM especialistas WHERE ativo ORDER BY id"),
    pool.query("SELECT id, nome, descricao, duracao_min, preco_centavos FROM servicos ORDER BY id"),
  ]);
  return NextResponse.json({ especialistas: e.rows, servicos: s.rows });
});
