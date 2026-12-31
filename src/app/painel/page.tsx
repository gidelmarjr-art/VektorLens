import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { FUSO } from "@/lib/agenda";
import { pool } from "@/lib/banco";
import { CORES, RECEITAS, reais } from "@/lib/catalogo";
import { TRANSICOES } from "@/lib/esquemas";
import { temSessao } from "@/lib/seguranca";
import { Acoes, Sair } from "@/components/painel/Acoes";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };
const NOME: Record<string, string> = { pendente: "Pendente", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado", recebido: "Recebido", em_producao: "Em produção", enviado: "Enviado", entregue: "Entregue" };
const ACAO: Record<string, string> = {
  agendamento_criado: "Agendamento criado", agendamento_conflito: "Horário disputado, recusado", agendamento_invalido: "Agendamento com dados inválidos", agendamento_status: "Agendamento atualizado",
  pedido_criado: "Pedido criado", pedido_invalido: "Pedido com dados inválidos", pedido_status: "Pedido atualizado", limite_excedido: "Limite de tentativas atingido",
  painel_entrou: "Entrada no painel", painel_senha_errada: "Senha errada no painel", painel_sem_sessao: "Acesso ao painel sem sessão", protocolo_inexistente: "Protocolo inexistente consultado",
};
const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO });
const curto = (d: Date) => d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: FUSO });
const soma = (dia: string, n: number) => new Date(Date.parse(dia + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

export default async function Painel({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await temSessao())) redirect("/painel/entrar");
  const q = await searchParams;
  const aba = q.aba === "pedidos" || q.aba === "registro" ? q.aba : "agenda";
  const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO }).format(new Date());
  const dia = z.iso.date().safeParse(q.dia).data ?? hoje;
  return (
    <main id="conteudo" className="pagina painel">
      <header><h1>Painel</h1>
        <nav aria-label="Áreas do painel">{[["agenda", "Agenda"], ["pedidos", "Pedidos"], ["registro", "Registro"]].map(([k, t]) => <Link key={k} href={k === "agenda" ? "/painel" : `/painel?aba=${k}`} aria-current={aba === k ? "page" : undefined}>{t}</Link>)}</nav><Sair /></header>
      <div key={aba + dia} className="assenta">{aba === "agenda" ? <Agenda dia={dia} hoje={hoje} /> : aba === "pedidos" ? <Pedidos /> : <Registro />}</div>
    </main>
  );
}

async function Agenda({ dia, hoje }: { dia: string; hoje: string }) {
  const { rows } = await pool.query(
    `SELECT a.id, a.protocolo, a.cliente_nome, a.cliente_contato, a.inicio_em, a.fim_em, a.status, e.nome AS especialista, s.nome AS servico, m.nome AS modelo
     FROM agendamentos a JOIN especialistas e ON e.id=a.especialista_id JOIN servicos s ON s.id=a.servico_id LEFT JOIN modelos_oculos m ON m.id=a.modelo_id
     WHERE a.inicio_em >= ($1::date)::timestamp AT TIME ZONE $2 AND a.inicio_em < ($1::date + 1)::timestamp AT TIME ZONE $2
     ORDER BY a.inicio_em, e.nome`, [dia, FUSO]);
  const t = new Date(dia + "T12:00:00Z").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <section>
      <div className="painel-dia"><Link href={`/painel?dia=${soma(dia, -1)}`} aria-label="Dia anterior">‹</Link><h2>{t}</h2><Link href={`/painel?dia=${soma(dia, 1)}`} aria-label="Próximo dia">›</Link>
        {dia !== hoje && <Link className="risco" href="/painel">Hoje</Link>}
        <form action="/painel"><input type="date" name="dia" defaultValue={dia} aria-label="Ir para a data" required /><button className="botao">Ir</button></form></div>
      {rows.length === 0 ? <p className="nota">Nenhum horário reservado neste dia.</p> : (
        <table><thead><tr><th>Horário</th><th>Cliente</th><th>Serviço</th><th>Especialista</th><th>Status</th><th><span className="oculto">Ações</span></th></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id}><td data-r="Horário">{hora(a.inicio_em)} às {hora(a.fim_em)}</td><td data-r="Cliente"><strong>{a.cliente_nome}</strong><small>{a.cliente_contato}</small></td>
              <td data-r="Serviço">{a.servico}<small>{a.modelo ? `Quer provar o ${a.modelo}` : ""}</small></td><td data-r="Especialista">{a.especialista}</td>
              <td data-r="Status"><span className={`st ${a.status}`}>{NOME[a.status]}</span><small>{a.protocolo}</small></td>
              <td><Acoes tipo="agendamentos" id={a.id} opcoes={TRANSICOES.agendamento[a.status as keyof typeof TRANSICOES.agendamento]} /></td></tr>))}</tbody></table>)}
    </section>
  );
}

async function Pedidos() {
  const { rows } = await pool.query(
    `SELECT p.*, (SELECT json_agg(json_build_object('modelo', m.nome, 'cor', i.cor, 'lente', l.nome, 'quantidade', i.quantidade) ORDER BY i.id)
       FROM itens_pedido i JOIN modelos_oculos m ON m.id=i.modelo_id JOIN lentes l ON l.slug=i.lente_slug WHERE i.pedido_id=p.id) AS itens
     FROM pedidos p ORDER BY p.criado_em DESC LIMIT 100`);
  return (
    <section>
      <h2>Últimos pedidos</h2>
      {rows.length === 0 ? <p className="nota">Nenhum pedido ainda.</p> : (
        <table><thead><tr><th>Recebido</th><th>Cliente</th><th>Itens</th><th>Total</th><th>Status</th><th><span className="oculto">Ações</span></th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id}><td data-r="Recebido">{curto(p.criado_em)}</td><td data-r="Cliente"><strong>{p.cliente_nome}</strong><small>{p.cliente_contato}</small><small>{p.cidade}</small></td>
              <td data-r="Itens">{p.itens.map((i: { modelo: string; cor: string; lente: string; quantidade: number }, k: number) => <span className="linha" key={k}>{i.quantidade} × {i.modelo}, {CORES[i.cor]?.nome.toLowerCase()}, lente {i.lente.toLowerCase()}</span>)}<small>{RECEITAS[p.receita as keyof typeof RECEITAS]}</small></td>
              <td data-r="Total">{reais(p.total_centavos)}</td><td data-r="Status"><span className={`st ${p.status}`}>{NOME[p.status]}</span><small>{p.protocolo}</small></td>
              <td><Acoes tipo="pedidos" id={p.id} opcoes={TRANSICOES.pedido[p.status as keyof typeof TRANSICOES.pedido]} /></td></tr>))}</tbody></table>)}
    </section>
  );
}

async function Registro() {
  const { rows } = await pool.query("SELECT id, acao, ip_hash, metadata_json, criado_em FROM audit_logs ORDER BY id DESC LIMIT 100");
  return (
    <section>
      <h2>Registro de atividade</h2>
      <table className="registro"><thead><tr><th>Quando</th><th>O que houve</th><th>Origem</th><th>Detalhe</th></tr></thead>
        <tbody>{rows.map((l) => { const m = l.metadata_json as Record<string, string>; return (
          <tr key={l.id}><td data-r="Quando">{curto(l.criado_em)}</td><td data-r="O que houve">{ACAO[l.acao] ?? l.acao}</td><td data-r="Origem"><code>{l.ip_hash?.slice(0, 8) ?? "sistema"}</code></td>
            <td data-r="Detalhe">{m.para ? `${NOME[m.de]} para ${NOME[m.para]}` : m.campo ? `Campo ${m.campo}` : m.rota ? `Rota ${m.rota}` : ""}</td></tr>); })}</tbody></table>
    </section>
  );
}
