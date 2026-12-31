import { z } from "zod";

const limpo = (min: number, max: number) =>
  z.string().transform((s) => s.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim()).pipe(z.string().min(min).max(max));

const email = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i;
export const contato = limpo(5, 120).refine((v) => email.test(v) || /^\d{10,13}$/.test(v.replace(/\D/g, "")) && /^[\d\s()+-]+$/.test(v), "Informe um e-mail ou telefone com DDD.");
export const nome = limpo(2, 80).refine((v) => /\p{L}/u.test(v), "Informe seu nome.");
export const slug = z.string().regex(/^[a-z-]{2,20}$/);
export const dia = z.iso.date();

export const esquemaAgendamento = z.strictObject({
  especialista_id: z.int().min(1).max(32767),
  servico_id: z.int().min(1).max(32767),
  modelo: slug.nullish(),
  cliente_nome: nome,
  cliente_contato: contato,
  inicio_em: z.iso.datetime({ offset: true }),
});

export const esquemaPedido = z.strictObject({
  chave_envio: z.uuid(),
  cliente_nome: nome,
  cliente_contato: contato,
  cidade: limpo(2, 80),
  receita: z.enum(["sem_grau", "enviar_depois", "medir_na_calibracao"]),
  itens: z.array(z.strictObject({ modelo: slug, cor: slug, lente: slug, quantidade: z.int().min(1).max(5) })).min(1).max(10),
});

export const statusAgendamento = z.enum(["pendente", "confirmado", "concluido", "cancelado"]);
export const statusPedido = z.enum(["recebido", "em_producao", "enviado", "entregue", "cancelado"]);

export const TRANSICOES = {
  agendamento: { pendente: ["confirmado", "cancelado"], confirmado: ["concluido", "cancelado"], concluido: [], cancelado: [] },
  pedido: { recebido: ["em_producao", "cancelado"], em_producao: ["enviado", "cancelado"], enviado: ["entregue"], entregue: [], cancelado: [] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export const primeiroErro = (e: z.ZodError) => {
  const i = e.issues[0];
  const campo: Record<string, string> = { cliente_nome: "nome", cliente_contato: "contato", cidade: "cidade", inicio_em: "horário", itens: "itens", receita: "receita" };
  const c = String(i?.path[0] ?? "");
  return { campo: c, erro: i?.code === "custom" ? i.message : `Confira o campo ${campo[c] ?? c ?? "enviado"}.` };
};
