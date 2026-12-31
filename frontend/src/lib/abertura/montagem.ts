/**
 * Vídeo com transparência para a montagem da abertura.
 * O arquivo é um H.264 comum: a metade de cima traz a cor já multiplicada pela opacidade e a de baixo, a opacidade.
 * O WebGL junta as duas a cada quadro, então o óculos flutua sobre a página em qualquer navegador.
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

/** Baixa o vídeo inteiro antes de começar (assim ele não engasga no meio) e devolve null se não der tempo. */
export async function abreMontagem(caixa: HTMLElement, src: string, espera: number, desiste: AbortSignal): Promise<Montagem | null> {
  const corta = new AbortController(), relogio = setTimeout(() => corta.abort(), espera);
  desiste.addEventListener("abort", () => corta.abort());
  const tela = document.createElement("canvas"), video = document.createElement("video");
  let url = "", g: WebGLRenderingContext | null = null;
  const fecha = () => { video.pause(); video.remove(); tela.remove(); if (url) URL.revokeObjectURL(url); g?.getExtension("WEBGL_lose_context")?.loseContext(); };
  try {
    g = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" });
    if (!g) throw new Error("sem WebGL");
    const gl = g, faz = (t: number, f: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, f); gl.compileShader(s); return s; };
    const p = g.createProgram()!; g.attachShader(p, faz(g.VERTEX_SHADER, VERT)); g.attachShader(p, faz(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error("programa");
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const l = g.getAttribLocation(p, "p"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.clearColor(0, 0, 0, 0);

    const baixa = async () => {
      const r = await fetch(src, { signal: corta.signal, credentials: "same-origin" });
      if (!r.ok) throw new Error("vídeo ausente");
      return r.blob();
    };
    // o Chrome pode derrubar a leitura quando ela pega o <link rel="preload"> no meio do caminho; na segunda vez o arquivo já está no cache
    const filme = await baixa().catch((e) => { if (e instanceof TypeError && !corta.signal.aborted) return baixa(); throw e; });
    url = URL.createObjectURL(filme);
    video.muted = true; video.playsInline = true; video.preload = "auto"; video.setAttribute("aria-hidden", "true"); video.className = "montagem-video"; video.src = url;
    caixa.prepend(tela, video); // fora da página o Safari não decodifica
    await new Promise<void>((ok, nao) => { video.onloadeddata = () => ok(); video.onerror = () => nao(new Error("vídeo")); corta.signal.addEventListener("abort", () => nao(new Error("tempo"))); });
    g.uniform1f(g.getUniformLocation(p, "meio"), .5 / video.videoHeight); // meio pixel de folga entre as duas metades
    tela.width = video.videoWidth; tela.height = video.videoHeight / 2; g.viewport(0, 0, tela.width, tela.height);
    let ultimo = -1;
    const pinta = () => {
      if (video.readyState < 2 || video.currentTime === ultimo) return;
      ultimo = video.currentTime; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    await video.play(); // recusado, por exemplo, no modo de pouca energia do iPhone
    if (corta.signal.aborted) throw new Error("tempo");
    return { video, tela, pinta, fecha };
  } catch {
    fecha(); return null;
  } finally { clearTimeout(relogio); }
}
