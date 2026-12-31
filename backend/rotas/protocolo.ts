import { NextResponse } from "next/server";
import { pool } from "../banco/conexao";
import { auditar, Falha, limitar, rota } from "../seguranca/seguranca";

export const GET = rota(async (req, { params }: { params: Promise<{ codigo: string }> }) => {
  await limitar(req, "protocolo", 20, 60);
  const cod = (await params).codigo.toUpperCase();
  if (!/^[AP]-[2-9A-Z]{5}-[2-9A-Z]{5}$/.test(cod)) throw new Falha(400, "O protocolo tem o formato A-XXXXX-XXXXX ou P-XXXXX-XXXXX.");
  // Devolve só o andamento: nada de nome ou contato, já que o código pode ser compartilhado.
  const { rows } = cod[0] === "A"
    ? await pool.query(
        `SELECT 'agendamento' AS tipo, a.protocolo, a.status, a.inicio_em, s.nome AS servico, e.nome AS especialista, m.nome AS modelo
         FROM agendamentos a JOIN servicos s ON s.id=a.servico_id JOIN especialistas e ON e.id=a.especialista_id
         LEFT JOIN modelos_oculos m ON m.id=a.modelo_id WHERE a.protocolo=$1`, [cod])
    : await pool.query(
        `SELECT 'pedido' AS tipo, p.protocolo, p.status, p.criado_em, p.total_centavos, p.receita,
           (SELECT json_agg(json_build_object('modelo', m.nome, 'cor', i.cor, 'lente', l.nome, 'quantidade', i.quantidade) ORDER BY i.id)
            FROM itens_pedido i JOIN modelos_oculos m ON m.id=i.modelo_id JOIN lentes l ON l.slug=i.lente_slug WHERE i.pedido_id=p.id) AS itens
         FROM pedidos p WHERE p.protocolo=$1`, [cod]);
  if (!rows[0]) { await auditar("protocolo_inexistente", req); throw new Falha(404, "Não encontramos esse protocolo."); }
  return NextResponse.json(rows[0]);
});
