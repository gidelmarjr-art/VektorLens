import type { Slug } from "./catalogo";
/** Cor de capa: a primeira de cada modelo, a mesma usada nas fotos de perfil e solar. */
export const CAPA: Record<Slug, string> = { eixo: "preto", orbita: "tartaruga", prisma: "ouro", tangente: "vinho", meridiano: "ambar", zenite: "aco", azimute: "preto", apice: "preto", nadir: "osso", foco: "aco", vertice: "petroleo", paralelo: "grafite", radiano: "ouro", solsticio: "fume", arco: "oliva" };
export const CORES_DE: Record<Slug, string[]> = {
  eixo: ["preto", "tartaruga", "petroleo"], orbita: ["tartaruga", "fume", "preto"], prisma: ["ouro", "aco", "grafite"], tangente: ["vinho", "preto", "tartaruga"],
  meridiano: ["ambar", "tartaruga", "preto"], zenite: ["aco", "ouro", "grafite"], azimute: ["preto", "tartaruga", "oliva"], apice: ["preto", "oliva", "vinho"],
  nadir: ["osso", "preto", "fume"], foco: ["aco", "ouro", "grafite"],
  vertice: ["petroleo", "tartaruga", "preto"], paralelo: ["grafite", "ouro", "aco"], radiano: ["ouro", "aco", "grafite"], solsticio: ["fume", "vinho", "preto"], arco: ["oliva", "osso", "tartaruga"],
};
