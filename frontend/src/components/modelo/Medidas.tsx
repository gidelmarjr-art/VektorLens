import type { Modelo } from "@/lib/catalogo/catalogo";

/** Desenho técnico na escala real do modelo (1 unidade = 1 mm). */
export function Medidas({ m }: { m: Modelo }) {
  const { lente: l, ponte: p, altura: a, largura: w, haste } = m.medidas;
  const H = (x1: number, x2: number, y: number, t: string) => (
    <g key={t}><path d={`M${x1},${y} H${x2} M${x1},${y - 1.6} V${y + 1.6} M${x2},${y - 1.6} V${y + 1.6}`} /><text x={(x1 + x2) / 2} y={y + 5.4}>{t}</text></g>
  );
  return (
    <figure className="medidas">
      <svg viewBox="-84 -34 168 80" role="img" aria-label={`Lente ${l} mm, ponte ${p} mm, altura ${a} mm, largura total ${w} mm, haste ${haste} mm`}>
        <path className="corpo" d={m.silhueta} />
        {H(-p / 2 - l, -p / 2, 27, `${l}`)}{H(-p / 2, p / 2, 27, `${p}`)}{H(-w / 2, w / 2, 37, `${w} mm`)}
        <g><path d={`M${w / 2 + 5},${-a / 2} V${a / 2} M${w / 2 + 3.4},${-a / 2} h3.2 M${w / 2 + 3.4},${a / 2} h3.2`} /><text x={w / 2 + 10.5} y={1.4}>{a}</text></g>
      </svg>
      <figcaption><dl><div><dt>Lente</dt><dd>{l} mm</dd></div><div><dt>Ponte</dt><dd>{p} mm</dd></div><div><dt>Altura da lente</dt><dd>{a} mm</dd></div><div><dt>Haste</dt><dd>{haste} mm</dd></div><div><dt>Largura total</dt><dd>{w} mm</dd></div></dl></figcaption>
    </figure>
  );
}
