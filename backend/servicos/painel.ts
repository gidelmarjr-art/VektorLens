import "server-only";
import { pool } from "../banco/conexao";
import { FUSO } from "./agenda";

/** O que a equipe vê em /painel. Quem chama confere a sessão antes (temSessao). */
export const agendaDoDia = async (dia: string) => (await pool.query(
  `SELECT a.id, a.protocolo, a.cliente_nome, a.cliente_contato, a.inicio_em, a.fim_em, a.status, e.nome AS especialista, s.nome AS servico, m.nome AS modelo
     FROM agendamentos a JOIN especialistas e ON e.id=a.especialista_id JOIN servicos s ON s.id=a.servico_id LEFT JOIN modelos_oculos m ON m.id=a.modelo_id
     WHERE a.inicio_em >= ($1::date)::timestamp AT TIME ZONE $2 AND a.inicio_em < ($1::date + 1)::timestamp AT TIME ZONE $2
     ORDER BY a.inicio_em, e.nome`, [dia, FUSO])).rows;

export const ultimosPedidos = async () => (await pool.query(
  `SELECT p.*, (SELECT json_agg(json_build_object('modelo', m.nome, 'cor', i.cor, 'lente', l.nome, 'quantidade', i.quantidade) ORDER BY i.id)
       FROM itens_pedido i JOIN modelos_oculos m ON m.id=i.modelo_id JOIN lentes l ON l.slug=i.lente_slug WHERE i.pedido_id=p.id) AS itens
     FROM pedidos p ORDER BY p.criado_em DESC LIMIT 100`)).rows;

export const registroDeAtividade = async () => (await pool.query("SELECT id, acao, ip_hash, metadata_json, criado_em FROM audit_logs ORDER BY id DESC LIMIT 100")).rows;
