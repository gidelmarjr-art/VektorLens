import { NextResponse } from "next/server";
import { z } from "zod";
import { horarios } from "../servicos/agenda";
import { pool } from "../banco/conexao";
import { dia } from "../seguranca/esquemas";
import { Falha, limitar, rota } from "../seguranca/seguranca";

const id = z.coerce.number().int().min(1).max(32767);

export const GET = rota(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await limitar(req, "horarios", 120, 60);
  const q = new URL(req.url).searchParams;
  const e = id.safeParse((await params).id), s = id.safeParse(q.get("servico_id")), d = dia.safeParse(q.get("data"));
  if (!e.success || !s.success || !d.success) throw new Falha(400, "Informe data (AAAA-MM-DD) e serviço.");
  const lista = await horarios(pool, e.data, s.data, d.data);
  if (!lista) throw new Falha(404, "Especialista ou serviço não encontrado.");
  return NextResponse.json({ data: d.data, horarios: lista });
});
