// Chama o Next em frontend/ com o .env.local da raiz, que é compartilhado com o banco (sozinho, o Next só procura dentro de frontend/).
// Uso: node frontend/scripts/next.mjs dev|build|start [opções do Next]
import { existsSync } from "node:fs";
import path from "node:path";

const SITE = path.resolve(import.meta.dirname, ".."), ENV = path.resolve(SITE, "../.env.local");
if (existsSync(ENV)) process.loadEnvFile(ENV); // não troca o que já veio do ambiente
const [comando, ...opcoes] = process.argv.slice(2);
process.argv = [process.execPath, "next", comando, SITE, ...opcoes];
await import("next/dist/bin/next");
