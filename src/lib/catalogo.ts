import medidas from "./medidas.json";
import silhuetas from "./silhuetas.json";

export type Slug = keyof typeof medidas;
export type Lente = "transparente" | "azul" | "foto" | "degrade" | "solar";

export const CORES: Record<string, { nome: string; hex: string }> = {
  preto: { nome: "Preto polido", hex: "#15181a" },
  tartaruga: { nome: "Tartaruga", hex: "#7a4219" },
  petroleo: { nome: "Petróleo translúcido", hex: "#2f7f8c" },
  fume: { nome: "Fumê translúcido", hex: "#8d979b" },
  ambar: { nome: "Âmbar translúcido", hex: "#cf8230" },
  vinho: { nome: "Vinho", hex: "#561522" },
  oliva: { nome: "Oliva", hex: "#474e26" },
  osso: { nome: "Osso", hex: "#e2d9c6" },
  aco: { nome: "Aço escovado", hex: "#b9bec1" },
  grafite: { nome: "Grafite", hex: "#474c50" },
  ouro: { nome: "Ouro pálido", hex: "#d2b57c" },
};

export const LENTES: Record<Lente, { nome: string; curto: string; texto: string; fundo: string }> = {
  transparente: { nome: "Transparente", curto: "Todo dia", texto: "Antirreflexo dos dois lados, com ou sem grau.", fundo: "linear-gradient(135deg,#fff,#dcebe6)" },
  azul: { nome: "Filtro de luz azul", curto: "Telas", texto: "Tom levemente quente para longas horas de tela.", fundo: "linear-gradient(135deg,#f7efc6,#cfd2ff)" },
  foto: { nome: "Fotossensível", curto: "Dentro e fora", texto: "Clara em casa, escurece no sol.", fundo: "linear-gradient(90deg,#e6ecec 50%,#5d676a 50%)" },
  degrade: { nome: "Degradê", curto: "Meio-termo", texto: "Escura em cima, clara embaixo.", fundo: "linear-gradient(180deg,#39464b,#e4eceb)" },
  solar: { nome: "Solar", curto: "Sol forte", texto: "Escura por inteiro.", fundo: "#262e31" },
};
export const ORDEM_LENTES = Object.keys(LENTES) as Lente[];

export const RECEITAS = {
  sem_grau: "Sem grau",
  enviar_depois: "Vou enviar a receita depois",
  medir_na_calibracao: "Quero medir na calibração",
} as const;

type Base = { nome: string; material: string; linha: string; texto: string };
const TEXTO: Record<Slug, Base> = {
  eixo: { nome: "Eixo", material: "Acetato", linha: "Retangular de cantos vivos", texto: "A linha do topo é quase reta e a base arredonda. É o desenho de partida da coleção: fica bem em mais rostos do que qualquer outro." },
  orbita: { nome: "Órbita", material: "Acetato", linha: "Redondo com ponte em chave", texto: "Um círculo quase perfeito, aro fino e um recorte pequeno na ponte para o nariz respirar." },
  prisma: { nome: "Prisma", material: "Metal", linha: "Hexagonal de fio", texto: "Seis lados desenhados com um fio de metal. O reflexo muda em cada aresta quando você vira a cabeça." },
  tangente: { nome: "Tangente", material: "Acetato", linha: "Gatinho de asa longa", texto: "O topo sai da ponte e sobe até a têmpora numa linha só. As hastes nascem no ponto mais alto." },
  meridiano: { nome: "Meridiano", material: "Acetato", linha: "Panto translúcido", texto: "Topo achatado, base redonda. O acetato translúcido deixa a cor da pele entrar no desenho." },
  zenite: { nome: "Zênite", material: "Metal", linha: "Aviador de ponte dupla", texto: "A gota clássica, com a lente mais larga da linha de metal e duas pontes para segurar a frente firme." },
  azimute: { nome: "Azimute", material: "Acetato e metal", linha: "Sobrancelha", texto: "Acetato em cima, fio de metal embaixo. O peso visual fica na linha das sobrancelhas." },
  apice: { nome: "Ápice", material: "Acetato", linha: "Quadrado grande", texto: "A maior frente da coleção e o acetato mais espesso. Feito para aparecer." },
  nadir: { nome: "Nadir", material: "Acetato", linha: "Oval baixo", texto: "Só 28 milímetros de altura de lente. Fica baixo no rosto e deixa as sobrancelhas livres." },
  foco: { nome: "Foco", material: "Metal sem aro", linha: "Octogonal flutuante", texto: "A lente é a armação: oito lados, quatro parafusos e nada em volta." },
  vertice: { nome: "Vértice", material: "Acetato", linha: "Panto de cantos lapidados", texto: "Redondo embaixo, cortado em cima. Os dois cantos retos quebram a luz dentro do acetato translúcido." },
  paralelo: { nome: "Paralelo", material: "Metal", linha: "Aviador quadrado", texto: "Duas barras sobre o nariz e a lente quase retangular: a presença do aviador sem a curva da gota." },
  radiano: { nome: "Radiano", material: "Metal", linha: "Redondo de fio", texto: "Um círculo de 48 milímetros num fio de metal. Quase tudo o que se vê é lente." },
  solsticio: { nome: "Solstício", material: "Acetato", linha: "Borboleta grande", texto: "A lente cresce do nariz para a têmpora e as duas pontas se abrem. Pede sol e um pouco de drama." },
  arco: { nome: "Arco", material: "Acetato", linha: "Meia-lua", texto: "Reto em cima, redondo embaixo, 27 milímetros de altura. Dá para ler pela lente e olhar o resto por cima dela." },
};

export const SLUGS = Object.keys(TEXTO) as Slug[];
export const MODELOS = SLUGS.map((slug) => ({ slug, ...TEXTO[slug], medidas: medidas[slug], silhueta: silhuetas[slug] }));
export type Modelo = (typeof MODELOS)[number];
export const modeloDe = (s: string) => MODELOS.find((m) => m.slug === s);
/** Gravação da haste, como o óptico lê: lente □ ponte haste */
export const gravacao = (m: Modelo) => `${m.medidas.lente}□${m.medidas.ponte} ${m.medidas.haste}`;
export const foto = (slug: string, cor: string, v: "frente" | "solar" | "perfil") => `/fotos/${slug}-${cor}-${v}.jpg`;
export const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: c % 100 ? 2 : 0 });
