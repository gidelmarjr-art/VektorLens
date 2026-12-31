/** Letreiro VektorLens: traço único, terminais cortados na altura da maiúscula, O como lente. */
const s = 12;
type L = { c: string; w: number; d: string[]; o?: boolean };
export const LETRAS: L[] = [
  { c: "V", w: 88, d: ["M2,-12 L44,112 L86,-12"] },
  { c: "E", w: 58, d: ["M6,0 V100", "M6,6 H58", "M6,50 H50", "M6,94 H58"] },
  { c: "K", w: 76, d: ["M6,0 V100", "M75,-12 L4,71.4", "M32,38 L79,112"] },
  { c: "T", w: 72, d: ["M0,6 H72", "M36,0 V100"] },
  { c: "O", w: 100, d: ["M50,6 A44,44 0 1 1 49.9,6 Z"], o: true },
  { c: "R", w: 66, d: ["M6,0 V100", "M6,6 H36 A23.5,23.5 0 0 1 36,53 H6", "M34,54 L65,112"] },
  { c: "L", w: 54, d: ["M6,0 V100", "M6,94 H54"] },
  { c: "E", w: 58, d: ["M6,0 V100", "M6,6 H58", "M6,50 H50", "M6,94 H58"] },
  { c: "N", w: 82, d: ["M6,0 V100", "M76,0 V100", "M-1,-10 L83,110"] },
  { c: "S", w: 64, d: ["M57,22 C54,11 45,6 33,6 C18,6 8,14 8,27 C8,40 18,45 32,49 C48,53.5 58,59 58,73 C58,87 47,94 32,94 C18,94 8,88 5,76"] },
];
const X: number[] = [];
let x = 0;
for (const l of LETRAS) { X.push(x); x += l.w + 13; }
export const LARGURA = x - 13;
const PASSA = "VKRN"; // letras de traço inclinado, que sobram para fora da altura e precisam do recorte

export function Marca({ className, id = "m", animada = false }: { className?: string; id?: string; animada?: boolean }) {
  return (
    <svg className={className} viewBox={`0 0 ${LARGURA} 100`} role="img" aria-label="VektorLens" fill="none" stroke="currentColor" strokeWidth={s} overflow="visible">
      <defs>
        {LETRAS.map((l, i) => (
          <clipPath key={i} id={`${id}${i}`}><rect x={0} y={0} width={l.w} height={100} /></clipPath>
        ))}
      </defs>
      {LETRAS.map((l, i) => (
        <g key={i} transform={`translate(${X[i]} 0)`} clipPath={animada || PASSA.includes(l.c) ? `url(#${id}${i})` : undefined /* o recorte cai em pixel inteiro e comeria a base do O e do S no logo pequeno */}>
          <g data-letra={animada ? "" : undefined}>
            {l.d.map((d) => <path key={d} d={d} />)}
            {l.o && <path className="cruz" d="M50,41 V59 M41,50 H59" strokeWidth={3.2} />}
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Uma letra isolada, para a carta de abertura. */
export function Letra({ i }: { i: number }) {
  const l = LETRAS[i];
  return (
    <svg viewBox={`0 0 ${l.w} 100`} fill="none" stroke="currentColor" strokeWidth={s} aria-hidden>
      {l.d.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

export const Cruz = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M8 1v14M1 8h14" />
  </svg>
);

export const Silhueta = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="-76 -30 152 60" fill="none" stroke="currentColor" aria-hidden><path d={d} strokeWidth="1.5" strokeLinejoin="round" /></svg>
);
