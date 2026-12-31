// Testa a API de ponta a ponta num banco descartável. Precisa do banco no ar e de `npm run build`.
import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import path from "node:path";
import pg from "pg";

const RAIZ = path.resolve(import.meta.dirname, "../.."), SQL = path.join(RAIZ, "backend/banco/migracoes");
process.loadEnvFile(path.join(RAIZ, ".env.local"));
const nome = "vl_teste_" + randomBytes(4).toString("hex"), PORTA = 3199, base = `http://localhost:${PORTA}`;
const url = new URL(process.env.DATABASE_URL); url.pathname = "/" + nome;
const mestre = new pg.Client({ connectionString: process.env.DATABASE_URL }); await mestre.connect();
await mestre.query(`CREATE DATABASE ${nome}`);
const db = new pg.Client({ connectionString: url.href }); await db.connect();
for (const f of readdirSync(SQL).filter((f) => f.endsWith(".sql")).sort()) await db.query(readFileSync(path.join(SQL, f), "utf8"));

const senha = randomBytes(12).toString("hex"), sal = randomBytes(16);
const srv = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "frontend", "-p", String(PORTA)], {
  cwd: RAIZ,
  env: { ...process.env, DATABASE_URL: url.href, PROXIES_CONFIAVEIS: "1", PAINEL_SENHA_HASH: `${sal.toString("hex")}:${scryptSync(senha, sal, 32).toString("hex")}` }, stdio: ["ignore", "pipe", "pipe"],
});
let saida = ""; srv.stdout.on("data", (d) => (saida += d)); srv.stderr.on("data", (d) => (saida += d));

let ok = 0; const falhas = [];
const e = (t, c, x = "") => { if (c) { ok++; console.log("  ok   ", t); } else { falhas.push(t); console.log("  FALHA", t, x); } };
let n = 0; const ipNovo = () => `10.1.${n >> 8}.${n++ & 255}`;
const manda = async (rota, corpo, { metodo = "POST", ip = ipNovo(), cab = {}, cru } = {}) => {
  const r = await fetch(base + rota, { method: metodo, headers: { "content-type": "application/json", origin: base, "x-forwarded-for": ip, ...cab }, body: cru ?? JSON.stringify(corpo) });
  return { s: r.status, h: r.headers, c: await r.json().catch(() => null) };
};
const pega = async (rota, cab = {}) => { const r = await fetch(base + rota, { headers: { "x-forwarded-for": ipNovo(), ...cab }, redirect: "manual" }); return { s: r.status, h: r.headers, c: r.headers.get("content-type")?.includes("json") ? await r.json() : await r.text() }; };
const contato = () => `t${n++}@exemplo.test`;

try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/api/modelos")).ok) break; } catch {} if (i > 80 || srv.exitCode !== null) throw new Error("servidor não subiu\n" + saida); await new Promise((r) => setTimeout(r, 250)); }

  console.log("catálogo e cabeçalhos");
  const cat = await pega("/api/modelos"); e("quinze modelos com preço", cat.c.modelos?.length === 15 && cat.c.modelos.every((m) => m.preco > 0));
  const home = await pega("/"); const csp = home.h.get("content-security-policy") ?? "";
  e("CSP com nonce e sem unsafe-inline em script", /script-src [^;]*'nonce-/.test(csp) && !/script-src [^;]*unsafe/.test(csp), csp);
  e("cabeçalhos de segurança", home.h.get("x-frame-options") === "DENY" && home.h.get("x-content-type-options") === "nosniff" && !!home.h.get("strict-transport-security") && !home.h.get("x-powered-by"));
  e("nonce muda a cada resposta", csp !== (await pega("/")).h.get("content-security-policy"));

  console.log("agenda");
  let d = new Date(Date.now() + 3 * 864e5); while (d.getUTCDay() === 0) d = new Date(+d + 864e5); const dia = d.toISOString().slice(0, 10);
  const grade = (esp = 1, ser = 1, q = dia) => pega(`/api/especialistas/${esp}/horarios?data=${q}&servico_id=${ser}`);
  const g = (await grade()).c.horarios; e("grade de 30 min sem o almoço", g.length === 16 && g.every((h) => h.livre), g.length);
  let dom = new Date(d); while (dom.getUTCDay() !== 0) dom = new Date(+dom + 864e5); e("domingo fechado", (await grade(1, 1, dom.toISOString().slice(0, 10))).c.horarios.length === 0);
  e("data inválida recusada", (await grade(1, 1, "2026-02-31")).s === 400);
  const ag = (o = {}) => ({ especialista_id: 1, servico_id: 1, modelo: "eixo", cliente_nome: "Teste Um", cliente_contato: contato(), inicio_em: g[0].inicio, ...o });

  const dupla = await Promise.all([manda("/api/agendamentos", ag()), manda("/api/agendamentos", ag())]);
  e("dois pedidos simultâneos no mesmo horário: um 201 e um 409", dupla.map((r) => r.s).sort().join() === "201,409", dupla.map((r) => r.s));
  const vinte = await Promise.all(Array.from({ length: 20 }, () => manda("/api/agendamentos", ag({ inicio_em: g[2].inicio }))));
  e("vinte simultâneos: só um entra", vinte.filter((r) => r.s === 201).length === 1 && vinte.filter((r) => r.s === 409).length === 19, vinte.map((r) => r.s).join());
  e("no banco há uma linha por horário", (await db.query("SELECT count(*)::int n FROM agendamentos WHERE inicio_em = ANY($1)", [[g[0].inicio, g[2].inicio]])).rows[0].n === 2);
  e("serviço de 60 min não invade horário ocupado", (await manda("/api/agendamentos", ag({ servico_id: 2, inicio_em: g[1].inicio }))).s === 409);
  e("outro especialista continua livre", (await manda("/api/agendamentos", ag({ especialista_id: 2 }))).s === 201);
  const cru = await db.query("INSERT INTO agendamentos (protocolo,especialista_id,servico_id,cliente_nome,cliente_contato,inicio_em,fim_em) VALUES ('X',1,1,'Direto','direto@x.test',$1::timestamptz + interval '10 min',$1::timestamptz + interval '40 min')", [g[0].inicio]).catch((x) => x);
  e("o banco recusa sobreposição mesmo sem a aplicação", cru.code === "23P01", cru.code);
  e("a grade mostra o horário como ocupado", (await grade()).c.horarios[0].livre === false);

  console.log("validação");
  for (const [t, o] of [["horário fora da grade", { inicio_em: `${dia}T03:07:00Z` }], ["passado", { inicio_em: "2020-01-06T13:00:00Z" }]]) e(`${t} recusado`, (await manda("/api/agendamentos", ag(o))).s === 422);
  for (const [t, o] of [["contato inválido", { cliente_contato: "abc" }], ["nome vazio", { cliente_nome: "  " }], ["campo extra", { status: "confirmado" }], ["tipo errado", { especialista_id: "1" }]]) e(`${t} recusado`, (await manda("/api/agendamentos", ag(o))).s === 400);
  e("especialista inexistente", (await manda("/api/agendamentos", ag({ especialista_id: 99 }))).s === 404);
  e("JSON quebrado", (await manda("/api/agendamentos", 0, { cru: "{" })).s === 400);
  e("corpo grande demais", (await manda("/api/agendamentos", ag({ cliente_nome: "a".repeat(20000) }))).s === 413);
  e("outra origem bloqueada", (await manda("/api/agendamentos", ag(), { cab: { origin: "https://outro.test" } })).s === 403);
  e("só JSON", (await manda("/api/agendamentos", ag(), { cab: { "content-type": "text/plain" } })).s === 415);
  const inj = await manda("/api/agendamentos", ag({ cliente_nome: "Bob'); DROP TABLE pedidos;--", inicio_em: g[5].inicio })); e("aspas no nome viram texto", inj.s === 201 && (await db.query("SELECT 1 FROM pedidos LIMIT 1")).rows.length === 0);

  console.log("limite de tentativas");
  const mesmo = []; for (let i = 0; i < 10; i++) mesmo.push((await manda("/api/agendamentos", ag({ inicio_em: g[0].inicio }), { ip: "10.9.9.9" })).s);
  e("a nona tentativa em 10 min recebe 429", mesmo.slice(0, 8).every((s) => s === 409) && mesmo[8] === 429 && mesmo[9] === 429, mesmo.join());
  const forj = []; for (let i = 0; i < 10; i++) forj.push((await manda("/api/agendamentos", ag({ inicio_em: g[0].inicio }), { ip: `8.8.8.${i}, 10.9.9.8` })).s);
  e("forjar X-Forwarded-For não escapa do limite", forj[9] === 429, forj.join());

  console.log("pedido");
  const pe = (o = {}) => ({ chave_envio: randomUUID(), cliente_nome: "Teste Dois", cliente_contato: contato(), cidade: "Recife", receita: "sem_grau", itens: [{ modelo: "eixo", cor: "preto", lente: "azul", quantidade: 2 }], ...o });
  const corpo = pe(), p1 = await manda("/api/pedidos", corpo); e("total calculado pelo banco", p1.s === 201 && p1.c.total_centavos === 2 * (189000 + 18000), p1.c);
  const p2 = await manda("/api/pedidos", corpo); e("reenvio devolve o mesmo pedido", p2.s === 200 && p2.c.protocolo === p1.c.protocolo);
  const junto = pe(), par = await Promise.all([manda("/api/pedidos", junto), manda("/api/pedidos", junto)]); e("clique duplo simultâneo cria um só", par[0].c.protocolo === par[1].c.protocolo && par.map((r) => r.s).sort().join() === "200,201", par.map((r) => r.s));
  e("preço enviado pelo cliente é recusado", (await manda("/api/pedidos", pe({ total_centavos: 1 }))).s === 400);
  e("cor que o modelo não tem", (await manda("/api/pedidos", pe({ itens: [{ modelo: "eixo", cor: "ouro", lente: "azul", quantidade: 1 }] }))).s === 422);
  e("quantidade negativa", (await manda("/api/pedidos", pe({ itens: [{ modelo: "eixo", cor: "preto", lente: "azul", quantidade: -1 }] }))).s === 400);

  console.log("protocolo");
  const feito = dupla.find((r) => r.s === 201).c, pr = await pega(`/api/protocolo/${feito.protocolo}`);
  e("mostra andamento sem nome nem contato", pr.s === 200 && pr.c.status === "pendente" && !/Teste Um|exemplo\.test|cliente/.test(JSON.stringify(pr.c)), pr.c);
  e("inexistente e malformado", (await pega("/api/protocolo/A-22222-22222")).s === 404 && (await pega("/api/protocolo/xyz")).s === 400);

  console.log("painel");
  const id = (await db.query("SELECT id FROM agendamentos WHERE protocolo=$1", [feito.protocolo])).rows[0].id, st = (s, cab) => manda(`/api/agendamentos/${id}/status`, { status: s }, { metodo: "PATCH", cab });
  e("sem sessão não muda status", (await st("confirmado")).s === 401);
  e("cookie adulterado não entra", (await st("confirmado", { cookie: "__Host-painel=9999999999.aaaa.bbbb" })).s === 401);
  const fora = await pega("/painel"); e("página do painel redireciona sem sessão", fora.s === 307 && !/Teste Um/.test(fora.c));
  e("senha errada", (await manda("/api/painel/entrar", { senha: "errada" })).s === 401);
  const en = await manda("/api/painel/entrar", { senha }), sc = en.h.get("set-cookie") ?? ""; e("senha certa abre sessão HttpOnly, Secure e SameSite", en.s === 200 && /HttpOnly/i.test(sc) && /Secure/i.test(sc) && /SameSite=strict/i.test(sc), sc.replace(/=[^;]+/, "=…"));
  const ck = { cookie: sc.split(";")[0] }; const tela = await pega(`/painel?dia=${dia}`, ck); e("painel lista o dia", tela.s === 200 && /Teste Um/.test(tela.c)); e("nome com marcação sai escapado", !/DROP TABLE pedidos;--<\/script/.test(tela.c));
  e("pendente não pula para concluído", (await st("concluido", ck)).s === 409);
  e("pendente → confirmado → concluído", (await st("confirmado", ck)).s === 200 && (await st("concluido", ck)).s === 200);
  e("concluído é final", (await st("cancelado", ck)).s === 409);
  const v = vinte.find((r) => r.s === 201).c, id2 = (await db.query("SELECT id FROM agendamentos WHERE protocolo=$1", [v.protocolo])).rows[0].id;
  await manda(`/api/agendamentos/${id2}/status`, { status: "cancelado" }, { metodo: "PATCH", cab: ck }); e("cancelar libera o horário", (await manda("/api/agendamentos", ag({ inicio_em: g[2].inicio }))).s === 201);
  const senhas = []; for (let i = 0; i < 8; i++) senhas.push((await manda("/api/painel/entrar", { senha: "x" + i }, { ip: "10.7.7.7" })).s); e("tentativas de senha têm limite", senhas.at(-1) === 429, senhas.join());

  console.log("banco");
  const abertas = (await db.query("SELECT relname FROM pg_class WHERE relkind='r' AND relnamespace='public'::regnamespace AND NOT relrowsecurity")).rows.map((r) => r.relname);
  e("nenhuma tabela aberta para outra conta do banco", !abertas.length, abertas.join());

  console.log("auditoria");
  const ac = (await db.query("SELECT acao, count(*)::int n FROM audit_logs GROUP BY 1")).rows.map((r) => r.acao);
  e("ações registradas", ["agendamento_criado", "agendamento_conflito", "agendamento_status", "pedido_criado", "painel_entrou", "painel_senha_errada", "limite_excedido"].every((a) => ac.includes(a)), ac.join());
  const audita = JSON.stringify((await db.query("SELECT * FROM audit_logs")).rows); e("auditoria sem IP, nome ou contato", !/10\.\d+\.\d+\.\d+|Teste|exemplo\.test/.test(audita));
} catch (x) { falhas.push(String(x)); console.error(x); }
finally {
  srv.kill(); await db.end(); await new Promise((r) => setTimeout(r, 300));
  await mestre.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`); await mestre.end();
}
const erros = saida.split("\n").filter((l) => /⨯|Error/.test(l)); if (erros.length) console.log("\nerros no servidor:\n" + erros.slice(0, 8).join("\n"));
console.log(`\n${ok} passaram, ${falhas.length} falharam`); process.exit(falhas.length ? 1 : 0);
