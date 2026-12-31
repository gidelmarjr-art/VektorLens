import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CORES, type Lente } from "@/lib/catalogo/catalogo";

/** Cena do configurador. Não toca no DOM: roda dentro de um worker (ou na página, onde não houver suporte). */
const TINTA: Record<Lente, { cor: string; topo: number; base: number }> = {
  transparente: { cor: "#dfeee9", topo: .06, base: .06 },
  azul: { cor: "#f0dc8c", topo: .2, base: .2 },
  foto: { cor: "#3f474a", topo: .12, base: .08 },
  degrade: { cor: "#10191d", topo: .86, base: .1 },
  solar: { cor: "#0c1214", topo: .9, base: .9 },
};
const METAL = new Set(["ouro", "aco", "grafite"]);
const TRANSL = new Set(["petroleo", "fume", "ambar"]);
const VOLTA = Math.PI * 2, DISSOLVE = .55;

export type Medida = { w: number; h: number; k: number };
export type Cena = {
  mostrar: (slug: string, cor: string, lado?: number) => Promise<void>;
  lente: (l: Lente, sol?: number) => void;
  chegada: (p: number) => void;
  medir: (m: Medida) => void;
  visivel: (v: boolean) => void;
  olhar: (x: number, y: number) => void;
  pegar: () => void;
  arrastar: (dx: number, dy: number) => void;
  soltar: () => void;
  destruir: () => void;
};

/** Mola sem oscilação, resolvida de forma exata: o movimento é o mesmo a 60 ou a 144 quadros por segundo. */
type Mola = { x: number; v: number };
const mola = (m: Mola, alvo: number, w: number, dt: number) => {
  const e = Math.exp(-w * dt), d = m.x - alvo, b = (m.v + w * d) * dt;
  m.x = alvo + (d + b) * e; m.v = (m.v - w * b) * e;
};

export function criarCena(tela: HTMLCanvasElement | OffscreenCanvas, op: Medida & { livre?: boolean; calmo?: boolean; origem?: string }): Cena {
  const rend = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "high-performance" });
  rend.toneMapping = T.NeutralToneMapping; rend.toneMappingExposure = 1.05;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(16, 2, 1, 400);
  cena.environment = estudio(rend);
  const eixo = new T.Group(); cena.add(eixo);
  const chao = new T.MeshBasicMaterial({ map: mancha(), transparent: true, depthWrite: false, opacity: 0 });
  const sombra = new T.Mesh(new T.PlaneGeometry(26, 7), chao);
  sombra.position.set(0, -2.75, -1); sombra.rotation.x = -Math.PI / 2 + .16; cena.add(sombra);

  const base = op.origem ?? "", carregador = new GLTFLoader(), modelos = new Map<string, Promise<T.Group>>();
  const tart = new T.Texture(); tart.wrapS = tart.wrapT = T.RepeatWrapping; tart.colorSpace = T.SRGBColorSpace; tart.anisotropy = 8; tart.flipY = false;
  let tartaruga: Promise<void> | null = null;
  const pedirTartaruga = () => (tartaruga ??= new T.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" }).loadAsync(base + "/modelos/tartaruga.jpg").then((b) => { tart.image = b; tart.needsUpdate = true; }));

  let medida: Medida = { w: op.w, h: op.h, k: op.k };
  let atual: T.Group | null = null, pedido = 0, sujo = true, visivel = true, vivo = true, arrasto = false, tipo: Lente = "transparente", sol = 0;
  let chega = op.livre ? 1 : 0, alvoY = 0, alvoX = 0, bY = 0, bX = 0;
  const giroY: Mola = { x: 0, v: 0 }, giroX: Mola = { x: 0, v: 0 }, vinda: Mola = { x: chega, v: 0 };

  /* ---- página do produto: a cena nasce no enquadramento exato da foto que está por baixo e depois se aproxima ---- */
  const pouso: Mola = { x: op.livre && !op.calmo ? 1 : 0, v: 0 }; let perto = 0, longe = 0, desce = 0, noAr = 0;

  /* ---- materiais: um por cor, reaproveitado, para nenhum shader ser compilado duas vezes ---- */
  const guarda = <V,>(f: (c: string) => V) => { const g = new Map<string, V>(); return (c: string) => { let v = g.get(c); if (v === undefined) g.set(c, (v = f(c))); return v; }; };
  const acetato = guarda((cor) => {
    const t = TRANSL.has(cor);
    return new T.MeshPhysicalMaterial({ color: cor === "tartaruga" ? "#ffffff" : CORES[cor]?.hex, map: cor === "tartaruga" ? tart : null, roughness: .22, clearcoat: 1, clearcoatRoughness: .04, ior: 1.5, transparent: t, opacity: t ? .84 : 1, envMapIntensity: t ? 1.15 : 1 });
  });
  const metal = guarda((cor) => new T.MeshStandardMaterial({ color: CORES[cor]?.hex ?? "#b9bec1", metalness: 1, roughness: .2, envMapIntensity: 1.25 }));
  const plaqueta = new T.MeshPhysicalMaterial({ color: "#eef3f2", transparent: true, opacity: .5, roughness: .1, clearcoat: 1 });
  const quina = new T.MeshPhysicalMaterial({ color: "#7f9a9a", transparent: true, opacity: .85, roughness: .12, clearcoat: 1 }); // corte da lente sem aro
  const reflexo = new T.MeshPhysicalMaterial({ color: "#000", roughness: 0, ior: 1.7, envMapIntensity: 1.1, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  const filme = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true, toneMapped: false, side: T.FrontSide });

  /* ---- lente: a tinta anda até a cor pedida em vez de trocar de uma vez ---- */
  const destino = () => { const { cor, topo, base: b } = TINTA[tipo], c = new T.Color(cor), e = tipo === "foto" ? sol * .74 : 0; return [c.r, c.g, c.b, topo + e, b + e]; };
  let tinta = destino(), alvoTinta = tinta, tingindo = false;
  function pinta() {
    const [r, g, b, topo, fundo] = tinta;
    atual?.traverse((o) => {
      const m = o as T.Mesh; if (!m.isMesh || m.material !== filme) return;
      const pos = m.geometry.getAttribute("position"), n = pos.count;
      let s = m.geometry.userData.s as Float32Array | undefined, cor = m.geometry.getAttribute("color") as T.BufferAttribute | undefined;
      if (!s) {
        m.geometry.computeBoundingBox(); const cx = m.geometry.boundingBox!, h = cx.max.y - cx.min.y; s = new Float32Array(n);
        for (let i = 0; i < n; i++) { const v = (pos.getY(i) - cx.min.y) / h; s[i] = v * v * (3 - 2 * v); }
        m.geometry.userData.s = s; m.geometry.setAttribute("color", (cor = new T.BufferAttribute(new Float32Array(n * 4), 4)));
      }
      const a = cor!.array as Float32Array;
      for (let i = 0, j = 0; i < n; i++) { a[j++] = r; a[j++] = g; a[j++] = b; a[j++] = Math.min(.93, fundo + (topo - fundo) * s[i]); }
      cor!.needsUpdate = true;
    });
  }
  function vestir(modelo: T.Group, cor: string) {
    const g = modelo.clone(true), eMetal = METAL.has(cor), ac = acetato(eMetal ? (cor === "ouro" ? "tartaruga" : "preto") : cor);
    const me = metal(eMetal ? cor : ["tartaruga", "ambar", "vinho", "oliva"].includes(cor) ? "ouro" : "aco"), pecas: T.Mesh[] = [];
    g.traverse((o) => { if ((o as T.Mesh).isMesh) pecas.push(o as T.Mesh); });
    for (const m of pecas) {
      const nome = (m.name || m.parent?.name || "").replace(/_\d+$/, "");
      if (nome.startsWith("lente")) { m.material = filme; m.renderOrder = 2; const r = new T.Mesh(m.geometry, reflexo); r.renderOrder = 3; m.add(r); }
      else if (nome.startsWith("armacao") || nome.startsWith("ponteira")) { m.material = ac; m.renderOrder = 1; }
      else if (nome.startsWith("plaqueta")) { m.material = plaqueta; m.renderOrder = 1; }
      else if (nome.startsWith("borda")) { m.material = quina; m.renderOrder = 1; }
      else m.material = me;
    }
    return g;
  }

  /* ---- troca: o último quadro fica congelado numa textura e se dissolve sobre o modelo novo ---- */
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), cena2 = new T.Scene();
  let foto: T.FramebufferTexture | null = null, resta = 0, proximo: { g: T.Group; lado: number } | null = null;
  const veu = new T.RawShaderMaterial({
    uniforms: { t: { value: null }, a: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusConstantAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusConstantAlphaFactor,
    vertexShader: "attribute vec3 position; varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "precision highp float; uniform sampler2D t; uniform float a; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u) * a; }",
  });
  const pano = new T.Mesh(new T.PlaneGeometry(2, 2), veu); pano.frustumCulled = false; cena2.add(pano);

  function quadro() {
    rend.autoClear = true; rend.render(cena, cam);
    if (resta > 0 && foto) {
      const p = resta / DISSOLVE, a = p * p * (3 - 2 * p); veu.uniforms.t.value = foto; veu.uniforms.a.value = a; veu.blendAlpha = a;
      rend.autoClear = false; rend.render(cena2, cam2);
    }
  }
  /** De lado, as hastes saem do quadro: o giro passa a ser em torno do meio do óculos e, se ainda faltar largura, a câmera recua o necessário. */
  function cabe(giro: number) {
    const u = atual?.userData as { x: number; frente: number; fundo: number } | undefined; if (!u) return { x: 0, z: perto };
    const s = Math.sin(giro), c = Math.cos(giro), x = -(u.frente + u.fundo) / 2 * s * Math.abs(s), tan = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * .95; let z = perto;
    for (const px of [-u.x, u.x]) for (const pz of [u.frente, u.fundo]) z = Math.max(z, 2.2 + pz * c - px * s + Math.abs(px * c + pz * s + x) / tan);
    return { x, z };
  }
  function posa() {
    const p = vinda.x, v = 1 - p, q = cabe(giroY.x);
    eixo.rotation.set(.05 + giroX.x + v * 1.22, giroY.x, 0); eixo.position.set(q.x, -.1 - v * 1.1 + desce * pouso.x, 2.2); cam.position.z = q.z + (longe - q.z) * pouso.x;
    chao.opacity = .5 * Math.max(0, p * 1.6 - .6) * (1 - Math.min(1, Math.abs(Math.sin(giroY.x)) * .5));
  }
  function medir(m: Medida) {
    medida = m; const { w, h, k } = m; if (!w || !h) return;
    rend.setPixelRatio(k); rend.setSize(w, h, false); foto?.dispose(); foto = null; resta = 0;
    cam.aspect = w / h; const larg = op.livre ? 17.5 : w < 700 ? 16.5 : 24, tan = Math.tan((cam.fov * Math.PI) / 360);
    perto = Math.max(larg / 2 / tan / cam.aspect, 9.5 / 2 / tan); longe = 2.2 + (70.2 * h) / Math.max(w, h); // 70.2: escala da foto quadrada em "cover"
    cam.position.set(0, .25, perto); cam.lookAt(0, -.15, 0); cam.updateProjectionMatrix(); sujo = true;
    if (atual) { posa(); quadro(); } // redesenha já: mudar o tamanho apaga a tela
  }
  medir(medida);

  let q = 0, antes = 0;
  const laco = (t: number) => {
    if (!vivo) return; q = requestAnimationFrame(laco);
    const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = t;
    if (!visivel) return;
    const parado = Math.abs(alvoY - giroY.x) + Math.abs(alvoX - giroX.x) + Math.abs(giroY.v) + Math.abs(giroX.v) + Math.abs(chega - vinda.x) + Math.abs(vinda.v) + pouso.x < .0006;
    if (!sujo && parado && !tingindo && resta <= 0 && !proximo) return;
    sujo = false;
    if (proximo) {
      if (atual && !op.calmo) {
        posa(); quadro();
        const b = rend.getDrawingBufferSize(new T.Vector2());
        foto ??= new T.FramebufferTexture(b.x, b.y);
        rend.copyFramebufferToTexture(foto); resta = DISSOLVE;
        giroY.v += proximo.lado * 7;
      }
      if (atual) eixo.remove(atual);
      atual = proximo.g; eixo.add(atual); proximo = null; pinta();
      if (pouso.x === 1) desce = atual.userData.h / 2 - 2.34; // na foto todos pousam na mesma linha de chão
    }
    mola(giroY, alvoY, arrasto ? 22 : 7.5, dt); mola(giroX, alvoX, arrasto ? 22 : 7.5, dt); mola(vinda, chega, 16, dt);
    if (atual && pouso.x > 0 && (noAr += dt) > .5) { mola(pouso, 0, 4.2, dt); if (pouso.x < .0005) pouso.x = 0; }
    if (tingindo) {
      const f = op.calmo ? 1 : 1 - Math.exp(-dt * 5); let falta = 0;
      tinta = tinta.map((v, i) => { const n = v + (alvoTinta[i] - v) * f; falta += Math.abs(alvoTinta[i] - n); return n; });
      if (falta < .004) { tinta = alvoTinta; tingindo = false; }
      pinta();
    }
    posa(); quadro();
    if (resta > 0 && (resta -= dt) <= 0) sujo = true; // um último quadro já sem o véu
  };
  q = requestAnimationFrame(laco);

  return {
    async mostrar(slug, cor, lado = 0) {
      const n = ++pedido;
      if (!modelos.has(slug)) modelos.set(slug, carregador.loadAsync(`${base}/modelos/${slug}.glb`).then((g) => {
        const cx = new T.Group(); cx.add(g.scene); const b = new T.Box3().setFromObject(g.scene);
        const pe = Math.max(b.min.y, -2.6); g.scene.position.set(0, -(b.max.y + pe) / 2, 0); cx.userData = { h: b.max.y - pe, x: Math.max(-b.min.x, b.max.x), frente: b.max.z, fundo: b.min.z }; return cx;
      }));
      let modelo: T.Group;
      try { [modelo] = await Promise.all([modelos.get(slug)!, cor === "tartaruga" || cor === "ouro" ? pedirTartaruga() : null]); } catch (e) { modelos.delete(slug); tartaruga = null; throw e; }
      if (n !== pedido || !vivo) return;
      const g = vestir(modelo, cor);
      await rend.compileAsync(g, cam, cena); // só entra em cena com os shaders prontos
      if (n !== pedido || !vivo) return;
      proximo = { g, lado };
    },
    lente(l, s = 0) { const troca = l !== tipo || s !== sol; tipo = l; sol = s; alvoTinta = destino(); if (!atual) { tinta = alvoTinta; return; } if (troca) tingindo = true; },
    chegada(p) { chega = p; if (!atual) { vinda.x = p; vinda.v = 0; } },
    medir,
    visivel(v) { visivel = v; sujo = true; if (!v) { vinda.x = chega; vinda.v = 0; } },
    olhar(x, y) { if (arrasto || op.calmo) return; const v = Math.round(alvoY / VOLTA) * VOLTA; alvoY = v + x * .7; alvoX = y * .16; },
    pegar() { arrasto = true; bY = alvoY; bX = alvoX; },
    arrastar(dx, dy) { alvoY = bY + dx * .008; alvoX = Math.max(-.5, Math.min(1.2, bX + dy * .005)); },
    soltar() { arrasto = false; alvoY = Math.round(alvoY / VOLTA) * VOLTA + (op.livre ? Math.sin(alvoY) * .6 : 0); alvoX = 0; },
    destruir() {
      vivo = false; cancelAnimationFrame(q);
      modelos.forEach((m) => m.then((g) => g.traverse((o) => (o as T.Mesh).geometry?.dispose())).catch(() => {}));
      tart.dispose(); foto?.dispose(); cena.environment?.dispose(); rend.dispose(); rend.forceContextLoss();
    },
  };
}

/** Softboxes de estúdio: fundo cinza médio e faixas claras que desenham as arestas. */
function estudio(rend: T.WebGLRenderer) {
  const s = new T.Scene(); s.background = new T.Color(.42, .45, .46);
  const caixa = (w: number, h: number, x: number, y: number, z: number, f: number, cor = "#fff") => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  caixa(16, 6, 0, 10, 2, 9); caixa(3, 14, -11, 2, 5, 7, "#eef8ff"); caixa(2.4, 12, 11, 3, 3, 5, "#fff3e2"); caixa(18, 1.6, 0, 5.4, 13, 2.6); caixa(30, 14, 0, -9, 4, .75);
  const g = new T.PMREMGenerator(rend), r = g.fromScene(s, .025).texture; g.dispose();
  return r;
}
function mancha() {
  const c = typeof document === "undefined" ? new OffscreenCanvas(512, 128) : Object.assign(document.createElement("canvas"), { width: 512, height: 128 });
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.scale(4, 1); const r = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  r.addColorStop(0, "rgba(16,25,28,.62)"); r.addColorStop(.45, "rgba(16,25,28,.26)"); r.addColorStop(1, "rgba(16,25,28,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}
