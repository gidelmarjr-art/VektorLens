import "server-only";
import { pool } from "../banco/conexao";

export async function catalogo() {
  const [m, l] = await Promise.all([
    pool.query("SELECT slug, nome, categoria, preco_base_centavos AS preco, cores FROM modelos_oculos WHERE ativo ORDER BY id"),
    pool.query("SELECT slug, nome, acrescimo_centavos AS acrescimo FROM lentes ORDER BY acrescimo_centavos, slug"),
  ]);
  return {
    modelos: m.rows as { slug: string; nome: string; categoria: string; preco: number; cores: string[] }[],
    lentes: l.rows as { slug: string; nome: string; acrescimo: number }[],
  };
}
