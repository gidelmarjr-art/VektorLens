import { NextResponse } from "next/server";
import { pool, transacao } from "../banco/conexao";
import { esquemaPedido, primeiroErro } from "../seguranca/esquemas";
import { auditar, Falha, ipHash, lerJson, limitar, novoProtocolo, rota } from "../seguranca/seguranca";

export const POST = rota(async (req) => {
  await limitar(req, "pedir", 8, 600);
  const v = esquemaPedido.safeParse(await lerJson(req));
  if (!v.success) {
    await auditar("pedido_invalido", req, { campo: String(v.error.issues[0]?.path[0] ?? "") });
    throw new Falha(400, primeiroErro(v.error).erro, { campo: primeiroErro(v.error).campo });
  }
  const d = v.data;
  try {
    const r = await transacao(async (c) => {
      // Preço sempre do banco: o navegador manda só o que foi escolhido, nunca valores.
      const [ms, ls] = [
        await c.query("SELECT id, slug, cores, preco_base_centavos FROM modelos_oculos WHERE ativo AND slug = ANY($1)", [d.itens.map((i) => i.modelo)]),
        await c.query("SELECT slug, acrescimo_centavos FROM lentes WHERE slug = ANY($1)", [d.itens.map((i) => i.lente)]),
      ];
      const itens = d.itens.map((i) => {
        const m = ms.rows.find((x) => x.slug === i.modelo), l = ls.rows.find((x) => x.slug === i.lente);
        if (!m || !l || !m.cores.includes(i.cor)) throw new Falha(422, "Um dos itens não está mais disponível. Revise o carrinho.", { campo: "itens" });
        return { ...i, id: m.id as number, unit: (m.preco_base_centavos + l.acrescimo_centavos) as number };
      });
      const total = itens.reduce((s, i) => s + i.unit * i.quantidade, 0);
      const { rows } = await c.query(
        `INSERT INTO pedidos (protocolo, chave_envio, cliente_nome, cliente_contato, cidade, receita, total_centavos)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, protocolo, total_centavos, status`,
        [novoProtocolo("P"), d.chave_envio, d.cliente_nome, d.cliente_contato, d.cidade, d.receita, total],
      );
      for (const i of itens)
        await c.query("INSERT INTO itens_pedido (pedido_id, modelo_id, cor, lente_slug, quantidade, preco_unitario_centavos) VALUES ($1,$2,$3,$4,$5,$6)",
          [rows[0].id, i.id, i.cor, i.lente, i.quantidade, i.unit]);
      await c.query("INSERT INTO audit_logs (acao, ip_hash, metadata_json) VALUES ('pedido_criado',$1,$2)", [ipHash(req), { id: rows[0].id, total }]);
      return rows[0];
    });
    const { id: _, ...publico } = r;
    return NextResponse.json(publico, { status: 201 });
  } catch (e) {
    const x = e as { code?: string; constraint?: string };
    if (x.code === "23505" && x.constraint?.includes("chave_envio")) {
      // Mesmo envio repetido (clique duplo, reenvio da rede): devolve o pedido já criado.
      const { rows } = await pool.query("SELECT protocolo, total_centavos, status FROM pedidos WHERE chave_envio=$1", [d.chave_envio]);
      return NextResponse.json(rows[0], { status: 200 });
    }
    throw e;
  }
});
