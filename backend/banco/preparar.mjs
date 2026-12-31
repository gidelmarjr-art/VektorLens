// Gera .env.local com segredos aleatórios (só na primeira vez), sobe o banco e aplica migracoes/*.sql.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import path from "node:path";
import pg from "pg";

const AQUI = import.meta.dirname, ENV = path.resolve(AQUI, "../../.env.local"), SQL = path.join(AQUI, "migracoes");
const s = (n = 24) => randomBytes(n).toString("base64url");
if (!existsSync(ENV)) {
  const banco = s(18), painel = s(9), sal = randomBytes(16);
  writeFileSync(ENV, [
    "# Gerado por npm run preparar. Não versionar.",
    `BANCO_SENHA=${banco}`,
    `DATABASE_URL=postgres://vektorlens:${banco}@127.0.0.1:5460/vektorlens`,
    `SEGREDO_SESSAO=${s(32)}`,
    `SEGREDO_IP=${s(32)}`,
    `# Senha do painel neste ambiente: ${painel}`,
    `PAINEL_SENHA_HASH=${sal.toString("hex")}:${scryptSync(painel, sal, 32).toString("hex")}`,
    "# Quantos proxies confiáveis existem na frente da aplicação (0 = nenhum)",
    "PROXIES_CONFIAVEIS=0", "",
  ].join("\n"));
  console.log("• .env.local criado (a senha do painel está num comentário dentro dele)");
}
process.loadEnvFile(ENV);
if (!process.argv.includes("--sem-docker"))
  execFileSync("docker", ["compose", "-f", path.join(AQUI, "docker-compose.yml"), "--env-file", ENV, "up", "-d", "--wait"], { stdio: "inherit" });

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("CREATE TABLE IF NOT EXISTS migracoes (arquivo text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())");
for (const f of readdirSync(SQL).filter((f) => f.endsWith(".sql")).sort()) {
  if ((await c.query("SELECT 1 FROM migracoes WHERE arquivo=$1", [f])).rowCount) continue;
  await c.query("BEGIN");
  try {
    await c.query(readFileSync(path.join(SQL, f), "utf8"));
    await c.query("INSERT INTO migracoes (arquivo) VALUES ($1)", [f]);
    await c.query("COMMIT");
    console.log("• aplicado", f);
  } catch (e) { await c.query("ROLLBACK"); throw e; }
}
await c.end();
console.log("• banco pronto em 127.0.0.1:5460");
