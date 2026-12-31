/**
 * Vídeo com transparência para a montagem da abertura.
 * O arquivo é um H.264 comum: a metade de cima traz a cor já multiplicada pela opacidade e a de baixo, a opacidade.
 * As duas se juntam a cada quadro, então o óculos flutua sobre a página em qualquer navegador:
 * com placa de vídeo, pelo WebGL; sem ela (aceleração gráfica desligada), pelo processador, com um filme menor.
 */
export type Montagem = { video: HTMLVideoElement; tela: HTMLCanvasElement; pinta: () => void; fecha: () => void };

const VERT = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
// as beiradas de cima e de baixo se apagam: em telas altas uma peça cortada pelo quadro some no escuro, sem linha reta
const FRAG = `precision mediump float;varying vec2 u;uniform sampler2D v;uniform float meio;
void main(){vec2 a=vec2(u.x,mix(meio,.5-meio,u.y));vec3 c=texture2D(v,a+vec2(0.,.5)).rgb;float o=clamp((texture2D(v,a).g-.012)*1.02,0.,1.);
float b=smoothstep(0.,.07,u.y)*smoothstep(0.,.07,1.-u.y);gl_FragColor=vec4(min(c,vec3(o+.004)),o)*b;}`;

export function leveParaMontagem() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !c?.saveData && !/2g|3g/.test(c?.effectiveType ?? "");
}

type Pintor = { comeca: (v: HTMLVideoElement) => void; pinta: (v: HTMLVideoElement) => void; fecha: () => void };

function comPlaca(tela: HTMLCanvasElement): Pintor | null {
  const g = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" });
  if (!g) return null;
  const fecha = () => g.getExtension("WEBGL_lose_context")?.loseContext();
  const faz = (t: number, f: string) => { const s = g.createShader(t)!; g.shaderSource(s, f); g.compileShader(s); return s; };
  const p = g.createProgram()!; g.attachShader(p, faz(g.VERTEX_SHADER, VERT)); g.attachShader(p, faz(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) { fecha(); return null; }
  g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const l = g.getAttribLocation(p, "p"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.clearColor(0, 0, 0, 0);
  let ultimo = -1;
  return {
    comeca: (v) => {
      g.uniform1f(g.getUniformLocation(p, "meio"), .5 / v.videoHeight); // meio pixel de folga entre as duas metades
      tela.width = v.videoWidth; tela.height = v.videoHeight / 2; g.viewport(0, 0, tela.width, tela.height);
    },
    pinta: (v) => {
      if (v.currentTime === ultimo) return;
      ultimo = v.currentTime; g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.drawArrays(g.TRIANGLES, 0, 3);
    },
    fecha,
  };
}

/** A mesma conta do FRAG, feita ponto a ponto. O teto de pontos mantém cada quadro dentro do tempo dele. */
const TETO = 1.3e6;
function semPlaca(tela: HTMLCanvasElement): Pintor {
  const sai = tela.getContext("2d", { willReadFrequently: true })!, meio = document.createElement("canvas"), le = meio.getContext("2d", { willReadFrequently: true, alpha: false })!;
  const opaco = Float32Array.from({ length: 256 }, (_, i) => Math.min(1, Math.max(0, (i / 255 - .012) * 1.02))), inverso = opaco.map((o) => (o ? 1 / o : 0));
  let fora: ImageData, beira: Float32Array, novo = true;
  const suave = (x: number) => { const t = Math.min(1, x / .07); return t * t * (3 - 2 * t); };
  return {
    comeca: (v) => {
      const k = Math.min(1, Math.sqrt(TETO / (v.videoWidth * v.videoHeight / 2))), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight / 2 * k);
      tela.width = meio.width = w; tela.height = h; meio.height = h * 2;
      fora = sai.createImageData(w, h); beira = Float32Array.from({ length: h }, (_, y) => 255 * suave((y + .5) / h) * suave(1 - (y + .5) / h));
      // só refaz a conta quando chega um quadro novo do filme
      if ("requestVideoFrameCallback" in v) { const chegou = () => { novo = true; v.requestVideoFrameCallback(chegou); }; v.requestVideoFrameCallback(chegou); }
    },
    pinta: (v) => {
      if (!novo && !v.ended) return;
      if ("requestVideoFrameCallback" in v) novo = false;
      const { width: w, height: h, data: s } = fora, m = w * h * 4;
      le.drawImage(v, 0, 0, w, h * 2); const e = le.getImageData(0, 0, w, h * 2).data;
      for (let y = 0, i = 0; y < h; y++) for (const b = beira[y], f = i + w * 4; i < f; i += 4) {
        const a = e[m + i + 1], q = inverso[a];
        if (!q) { s[i + 3] = 0; continue; }
        s[i] = e[i] * q; s[i + 1] = e[i + 1] * q; s[i + 2] = e[i + 2] * q; s[i + 3] = opaco[a] * b;
      }
      sai.putImageData(fora, 0, 0);
    },
    fecha: () => {},
  };
}

/** Baixa o vídeo inteiro antes de começar (assim ele não engasga no meio) e devolve null se não der tempo.
 *  No fim do prazo, se mais da metade já chegou, espera mais um pouco: o que falta vem logo. */
const FOLGA = 3500;
export async function abreMontagem(caixa: HTMLElement, endereco: (leve: boolean) => string, espera: number, desiste: AbortSignal): Promise<Montagem | null> {
  const corta = new AbortController(); let parte = 0;
  let relogio = setTimeout(() => { if (parte > .5) relogio = setTimeout(() => corta.abort(), FOLGA); else corta.abort(); }, espera);
  desiste.addEventListener("abort", () => corta.abort());
  let tela = document.createElement("canvas"), pintor = comPlaca(tela), url = "";
  const leve = !pintor, video = document.createElement("video");
  if (!pintor) { tela = document.createElement("canvas"); pintor = semPlaca(tela); }
  const { comeca, pinta, fecha: solta } = pintor;
  const fecha = () => { video.pause(); video.remove(); tela.remove(); if (url) URL.revokeObjectURL(url); solta(); };
  try {
    const baixa = async () => {
      const r = await fetch(endereco(leve), { signal: corta.signal, credentials: "same-origin" });
      if (!r.ok || !r.body) throw new Error("vídeo ausente");
      const total = Number(r.headers.get("content-length")), le = r.body.getReader(), pedacos: Uint8Array<ArrayBuffer>[] = [];
      for (let veio = 0; ;) {
        const { done, value } = await le.read(); if (done) break;
        pedacos.push(value); veio += value.length; if (total) parte = veio / total;
      }
      return new Blob(pedacos, { type: "video/mp4" });
    };
    // o Chrome pode derrubar a leitura quando ela pega o <link rel="preload"> no meio do caminho; na segunda vez o arquivo já está no cache
    const filme = await baixa().catch((e) => { if (e instanceof TypeError && !corta.signal.aborted) return baixa(); throw e; });
    url = URL.createObjectURL(filme);
    video.muted = true; video.playsInline = true; video.preload = "auto"; video.setAttribute("aria-hidden", "true"); video.className = "montagem-video"; video.src = url;
    caixa.prepend(tela, video); // fora da página o Safari não decodifica
    await new Promise<void>((ok, nao) => { video.onloadeddata = () => ok(); video.onerror = () => nao(new Error("vídeo")); corta.signal.addEventListener("abort", () => nao(new Error("tempo"))); });
    comeca(video);
    await video.play(); // recusado, por exemplo, no modo de pouca energia do iPhone
    if (corta.signal.aborted) throw new Error("tempo");
    return { video, tela, pinta: () => { if (video.readyState >= 2) pinta(video); }, fecha };
  } catch {
    fecha(); return null;
  } finally { clearTimeout(relogio); }
}
