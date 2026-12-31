import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, after } from "next/server";
import { pool } from "../banco/conexao";

export class Falha extends Error {
  constructor(public status: number, mensagem: string, public extra: Record<string, unknown> = {}) { super(mensagem); }
}

/** Só lê o X-Forwarded-For quando há proxies declarados, contando da direita para a esquerda.
 *  Sem proxy o cabeçalho pode ser forjado (o Next só o preenche se vier vazio): todos dividem uma cota só. */
function ip(req: Request) {
  const n = Number(process.env.PROXIES_CONFIAVEIS ?? 0);
  if (!(n > 0)) return "direto";
  const lista = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return lista.at(-n) ?? "desconhecido";
}
const hmac = (segredo: string | undefined, v: string) => {
  if (!segredo) throw new Error("Segredo ausente: rode npm run preparar");
  return createHmac("sha256", segredo).update(v).digest("base64url");
};
export const ipHash = (req: Request) => hmac(process.env.SEGREDO_IP, ip(req)).slice(0, 22);

export async function auditar(acao: string, req: Request | null, meta: Record<string, unknown> = {}) {
  await pool
    .query("INSERT INTO audit_logs (acao, ip_hash, metadata_json) VALUES ($1,$2,$3)", [acao, req ? ipHash(req) : null, meta])
    .catch((e) => console.error("auditoria falhou", e.code ?? e.message));
}

/** Janela fixa no banco: uma linha por chave e janela, incrementada de forma atômica. */
export async function limitar(req: Request, rota: string, max: number, segundos: number, sufixo = ipHash(req)) {
  const { rows } = await pool.query(
    `INSERT INTO limites (chave, janela) VALUES ($1, to_timestamp(floor(extract(epoch FROM now())/$2)*$2))
     ON CONFLICT (chave, janela) DO UPDATE SET contagem = limites.contagem + 1 RETURNING contagem`,
    [`${rota}:${sufixo}`, segundos],
  );
  if (Math.random() < 0.02) after(() => pool.query("DELETE FROM limites WHERE janela < now() - interval '1 day'").catch(() => {})); // depois da resposta, sem a instância ser suspensa no meio
  if (rows[0].contagem > max) {
    if (rows[0].contagem === max + 1) await auditar("limite_excedido", req, { rota });
    throw new Falha(429, "Muitas tentativas seguidas. Espere um pouco e tente de novo.", { "Retry-After": segundos });
  }
}

export async function lerJson(req: Request, maxBytes = 8_192) {
  const txt = await req.text();
  if (Buffer.byteLength(txt) > maxBytes) throw new Falha(413, "Conteúdo grande demais.");
  try { return JSON.parse(txt) as unknown; } catch { throw new Falha(400, "JSON inválido."); }
}

export function rota<A extends unknown[]>(fn: (req: Request, ...a: A) => Promise<Response>) {
  return async (req: Request, ...a: A) => {
    try {
      const r = await fn(req, ...a);
      if (!r.headers.has("cache-control")) r.headers.set("cache-control", "no-store");
      return r;
    } catch (e) {
      if (e instanceof Falha) {
        const { "Retry-After": espera, ...resto } = e.extra;
        return NextResponse.json({ erro: e.message, ...resto }, { status: e.status, headers: { "cache-control": "no-store", ...(espera ? { "Retry-After": String(espera) } : {}) } });
      }
      console.error(e);
      return NextResponse.json({ erro: "Algo falhou do nosso lado. Tente de novo em instantes." }, { status: 500 });
    }
  };
}

// 32 símbolos sem ambiguidade visual: 10 caracteres = 50 bits
const ALFA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const novoProtocolo = (tipo: "A" | "P") => `${tipo}-` + [...randomBytes(10)].map((b) => ALFA[b & 31]).join("").replace(/(.{5})/, "$1-");

// ---- sessão do painel ----
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-painel" : "painel";
const OITO_H = 8 * 3600;
export function senhaConfere(senha: string) {
  const [sal, hash] = (process.env.PAINEL_SENHA_HASH ?? "").split(":");
  if (!sal || !hash) return false;
  return timingSafeEqual(scryptSync(senha, Buffer.from(sal, "hex"), 32), Buffer.from(hash, "hex"));
}
export async function abrirSessao() {
  const corpo = `${Math.floor(Date.now() / 1000) + OITO_H}.${randomBytes(9).toString("base64url")}`;
  (await cookies()).set(COOKIE, `${corpo}.${hmac(process.env.SEGREDO_SESSAO, corpo)}`, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: OITO_H,
  });
}
export async function fecharSessao() { (await cookies()).delete(COOKIE); }
export async function temSessao() {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const i = v.lastIndexOf(".");
  const corpo = v.slice(0, i), a = Buffer.from(v.slice(i + 1)), b = Buffer.from(hmac(process.env.SEGREDO_SESSAO, corpo));
  return a.length === b.length && timingSafeEqual(a, b) && Number(corpo.split(".")[0]) > Date.now() / 1000;
}
export async function exigirSessao(req: Request) {
  if (!(await temSessao())) { await auditar("painel_sem_sessao", req); throw new Falha(401, "Entre no painel para continuar."); }
}
