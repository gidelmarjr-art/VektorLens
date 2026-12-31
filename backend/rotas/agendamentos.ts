import { NextResponse } from "next/server";
import { FUSO, horarios } from "../servicos/agenda";
import { transacao } from "../banco/conexao";
import { esquemaAgendamento, primeiroErro } from "../seguranca/esquemas";
import { auditar, Falha, ipHash, lerJson, limitar, novoProtocolo, rota } from "../seguranca/seguranca";

export const POST = rota(async (req) => {
  await limitar(req, "agendar", 8, 600);
  const v = esquemaAgendamento.safeParse(await lerJson(req));
  if (!v.success) {
    await auditar("agendamento_invalido", req, { campo: String(v.error.issues[0]?.path[0] ?? "") });
    throw new Falha(400, primeiroErro(v.error).erro, { campo: primeiroErro(v.error).campo });
  }
  const d = v.data;
  await limitar(req, "agendar-contato", 5, 86400, d.cliente_contato.toLowerCase().replace(/[\s()+-]/g, ""));
  const inicio = new Date(d.inicio_em);
  if (inicio.getTime() < Date.now()) throw new Falha(422, "Esse horário já passou. Escolha outro.", { campo: "inicio_em" });
  const data = new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO }).format(inicio);
  try {
    const r = await transacao(async (c) => {
      // Fila por especialista: a segunda requisição espera aqui e já enxerga a primeira gravada.
      await c.query("SELECT id FROM especialistas WHERE id=$1 AND ativo FOR UPDATE", [d.especialista_id]);
      const grade = await horarios(c, d.especialista_id, d.servico_id, data);
      if (!grade) throw new Falha(404, "Especialista ou serviço não encontrado.");
      const h = grade.find((g) => Date.parse(g.inicio) === inicio.getTime());
      if (!h) throw new Falha(422, "Esse horário não existe na agenda.", { campo: "inicio_em" });
      if (!h.livre) throw new Falha(409, "Esse horário acabou de ser reservado. Escolha outro.");
      const { rows } = await c.query(
        `INSERT INTO agendamentos (protocolo, especialista_id, servico_id, modelo_id, cliente_nome, cliente_contato, inicio_em, fim_em)
         SELECT $1,$2,s.id,(SELECT id FROM modelos_oculos WHERE slug=$4 AND ativo),$5,$6,$7::timestamptz,$7::timestamptz + make_interval(mins => s.duracao_min)
         FROM servicos s WHERE s.id=$3
         RETURNING id, protocolo, inicio_em, fim_em, status`,
        [novoProtocolo("A"), d.especialista_id, d.servico_id, d.modelo ?? null, d.cliente_nome, d.cliente_contato, inicio.toISOString()],
      );
      await c.query("INSERT INTO audit_logs (acao, ip_hash, metadata_json) VALUES ('agendamento_criado',$1,$2)", [ipHash(req), { id: rows[0].id }]);
      return rows[0];
    });
    const { id: _, ...publico } = r;
    return NextResponse.json(publico, { status: 201 });
  } catch (e) {
    const conflito = (e as { code?: string }).code === "23P01";
    if (conflito || (e instanceof Falha && e.status === 409)) {
      await auditar("agendamento_conflito", req, { especialista: d.especialista_id, inicio: d.inicio_em, via: conflito ? "restricao" : "grade" });
      throw new Falha(409, "Esse horário acabou de ser reservado. Escolha outro.");
    }
    throw e;
  }
});
