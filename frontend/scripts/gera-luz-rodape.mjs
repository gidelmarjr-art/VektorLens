// Gera public/veu.webp: a luz que passeia sobre o letreiro do rodapé.
// No centro é transparente com um brilho leve; em volta é a cor do fundo quase opaca, que esconde o contorno claro das letras.
import path from "node:path";
import sharp from "sharp";
const N = 512, FUNDO = [14, 23, 25], LUZ = [150, 190, 196], RAIO = .286; // RAIO: 1 = metade da imagem
const curva = (d) => { const k = Math.max(0, 1 - d); return k * k * (3 - 2 * k); };
const b = Buffer.alloc(N * N * 4);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const d = Math.hypot(x - (N - 1) / 2, y - (N - 1) / 2) / (N / 2), v = .87 * (1 - curva(d / RAIO)), g = .17 * curva(d / (RAIO * 1.25)), a = v + g * (1 - v), i = (y * N + x) * 4;
  for (let c = 0; c < 3; c++) b[i + c] = a ? Math.round((LUZ[c] * g * (1 - v) + FUNDO[c] * v) / a) : 0;
  b[i + 3] = Math.round(a * 255);
}
const r = await sharp(b, { raw: { width: N, height: N, channels: 4 } }).webp({ lossless: true }).toFile(path.resolve(import.meta.dirname, "../public/veu.webp"));
console.log("public/veu.webp", r.size);
