import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { transacao } from "../banco/conexao";
import { statusAgendamento, statusPedido, TRANSICOES } from "../seguranca/esquemas";
import { exigirSessao, Falha, ipHash, lerJson, limitar, rota } from "../seguranca/seguranca";

/** PATCH de status com transição controlada; usado por agendamentos e pedidos. */
export const rotaStatus = (tipo: "agendamento" | "pedido") =>
  rota(async (req, { params }: { params: Promise<{ id: string }> }) => {
    await exigirSessao(req);
    await limitar(req, "painel-status", 120, 60);
    const id = z.uuid().safeParse((await params).id);
    const corpo = z.strictObject({ status: tipo === "pedido" ? statusPedido : statusAgendamento }).safeParse(await lerJson(req, 512));
    if (!id.success || !corpo.success) throw new Falha(400, "Status inválido.");
    const tabela = tipo === "pedido" ? "pedidos" : "agendamentos";
    const novo = corpo.data.status;
    await transacao(async (c) => {
      const { rows } = await c.query(`SELECT status FROM ${tabela} WHERE id=$1 FOR UPDATE`, [id.data]);
      if (!rows[0]) throw new Falha(404, "Registro não encontrado.");
      const de = rows[0].status as string;
      const pode = (TRANSICOES[tipo] as Record<string, readonly string[]>)[de] ?? [];
      if (!pode.includes(novo)) throw new Falha(409, `Não dá para passar de ${de} para ${novo}.`);
      await c.query(`UPDATE ${tabela} SET status=$2 WHERE id=$1`, [id.data, novo]);
      await c.query("INSERT INTO audit_logs (acao, ip_hash, metadata_json) VALUES ($1,$2,$3)", [`${tipo}_status`, ipHash(req), { id: id.data, de, para: novo }]);
    });
    return NextResponse.json({ status: novo });
  });
