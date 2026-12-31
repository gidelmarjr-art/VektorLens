import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CORES, type Lente } from "./catalogo";

const TINTA: Record<Lente, { cor: string; topo: number; base: number }> = {
  transparente: { cor: "#dfeee9", topo: .06, base: .06 },
  azul: { cor: "#f0dc8c", topo: .2, base: .2 },
  foto: { cor: "#3f474a", topo: .12, base: .08 },
  degrade: { cor: "#10191d", topo: .86, base: .1 },
  solar: { cor: "#0c1214", topo: .9, base: .9 },
};
const METAL = new Set(["ouro", "aco", "grafite"]);
const TRANSL = new Set(["petroleo", "fume", "ambar"]);

export type Cena = {
  mostrar: (slug: string, cor: string) => Promise<void>;
  lente: (l: Lente, sol?: number) => void;
  chegada: (p: number) => void;
  destruir: () => void;
};

export function criarCena(tela: HTMLCanvasElement, op: { livre?: boolean } = {}): Cena {
  const rend = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "high-performance" });
  rend.toneMapping = T.NeutralToneMapping; rend.toneMappingExposure = 1.05;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(16, 2, 1, 400);
  cena.environment = estudio(rend);
  const eixo = new T.Group(); cena.add(eixo);
  const sombra = new T.Mesh(new T.PlaneGeometry(26, 7), new T.MeshBasicMaterial({ map: mancha(), transparent: true, depthWrite: false, opacity: 0 }));
  sombra.position.set(0, -2.75, -1); sombra.rotation.x = -Math.PI / 2 + .16; cena.add(sombra);

  const carregador = new GLTFLoader(), guardados = new Map<string, Promise<T.Group>>();
  const tart = new T.TextureLoader().load("/modelos/tartaruga.jpg", () => { sujo = true; });
  tart.wrapS = tart.wrapT = T.RepeatWrapping; tart.colorSpace = T.SRGBColorSpace; tart.anisotropy = 8;

  let atual: T.Group | null = null, pedido = 0, sujo = true, visivel = true, vivo = true;
  let p = op.livre ? 1 : 0, giroY = 0, alvoY = 0, giroX = 0, alvoX = 0, impulso = 0, arrasto = false, tipo: Lente = "transparente", sol = 0;

  const acetato = (cor: string) => {
    const t = TRANSL.has(cor);
    return new T.MeshPhysicalMaterial({ color: cor === "tartaruga" ? "#ffffff" : CORES[cor]?.hex, map: cor === "tartaruga" ? tart : null, roughness: .22, clearcoat: 1, clearcoatRoughness: .04, ior: 1.5, transparent: t, opacity: t ? .84 : 1, envMapIntensity: t ? 1.15 : 1 });
  };
  const metal = (cor: string) => new T.MeshStandardMaterial({ color: CORES[cor]?.hex ?? "#b9bec1", metalness: 1, roughness: .2, envMapIntensity: 1.25 });
  const reflexo = new T.MeshPhysicalMaterial({ color: "#000", roughness: 0, ior: 1.7, envMapIntensity: 1.1, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  const filme = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true, toneMapped: false, side: T.FrontSide });

  function pintaLentes() {
    const { cor, topo, base } = TINTA[tipo], c = new T.Color(cor).convertLinearToSRGB(), extra = tipo === "foto" ? sol * .74 : 0;
    atual?.traverse((o) => {
      const m = o as T.Mesh;
      if (!m.isMesh || !m.userData.filme) return;
      const pos = m.geometry.getAttribute("position"), n = pos.count, col = new Float32Array(n * 4);
      m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, h = b.max.y - b.min.y;
      for (let i = 0; i < n; i++) {
        const v = (pos.getY(i) - b.min.y) / h, s = v * v * (3 - 2 * v);
        col.set([c.r, c.g, c.b, Math.min(.93, base + (topo - base) * s + extra)], i * 4);
      }
      m.geometry.setAttribute("color", new T.BufferAttribute(col, 4));
    });
    sujo = true;
  }
  function veste(g: T.Group, cor: string) {
    const eMetal = METAL.has(cor), corM = eMetal ? cor : ["tartaruga", "ambar", "vinho", "oliva"].includes(cor) ? "ouro" : "aco";
    const ac = acetato(eMetal ? (cor === "ouro" ? "tartaruga" : "preto") : cor), me = metal(corM);
    const plaq = new T.MeshPhysicalMaterial({ color: "#eef3f2", transparent: true, opacity: .5, roughness: .1, clearcoat: 1 });
    const quina = new T.MeshPhysicalMaterial({ color: "#7f9a9a", transparent: true, opacity: .85, roughness: .12, clearcoat: 1 }); // corte da lente sem aro
    for (const o of [...g.children].flatMap((c) => { const l: T.Object3D[] = []; c.traverse((x) => l.push(x)); return l; })) {
      const m = o as T.Mesh; if (!m.isMesh || m.userData.brilho) continue;
      const nome = (m.name || m.parent?.name || "").replace(/_\d+$/, "");
      if (nome.startsWith("lente")) {
        if (!m.userData.filme) { m.userData.filme = true; m.material = filme; m.renderOrder = 2; const r = new T.Mesh(m.geometry, reflexo); r.userData.brilho = true; r.renderOrder = 3; m.add(r); }
      } else if (nome.startsWith("armacao") || nome.startsWith("ponteira")) { m.material = ac; m.renderOrder = 1; }
      else if (nome.startsWith("plaqueta") || nome.startsWith("borda")) { m.material = nome.startsWith("borda") ? quina : plaq; m.renderOrder = 1; }
      else m.material = me;
    }
  }

  const ajusta = () => {
    const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h) return;
    rend.setPixelRatio(Math.min(devicePixelRatio, 2)); rend.setSize(w, h, false);
    cam.aspect = w / h; const larg = op.livre ? 17.5 : w < 700 ? 16.5 : 24;
    cam.position.set(0, .25, Math.max(larg / 2 / Math.tan((cam.fov * Math.PI) / 360) / cam.aspect, 9.5 / 2 / Math.tan((cam.fov * Math.PI) / 360)));
    cam.lookAt(0, -.15, 0); cam.updateProjectionMatrix(); sujo = true;
  };
  const ro = new ResizeObserver(ajusta); ro.observe(tela);
  const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; sujo = true; }, { rootMargin: "80px" }); io.observe(tela);

  let x0 = 0, y0 = 0, bY = 0, bX = 0;
  const baixo = (e: PointerEvent) => { arrasto = true; x0 = e.clientX; y0 = e.clientY; bY = alvoY; bX = alvoX; tela.setPointerCapture(e.pointerId); };
  const anda = (e: PointerEvent) => {
    if (arrasto) { alvoY = bY + (e.clientX - x0) * .008; if (e.pointerType === "mouse") alvoX = Math.max(-.5, Math.min(1.2, bX + (e.clientY - y0) * .005)); }
    else if (e.pointerType === "mouse") { const b = tela.getBoundingClientRect(); alvoY = ((e.clientX - b.x) / b.width - .5) * .7; alvoX = ((e.clientY - b.y) / b.height - .5) * .16; }
  };
  const solta = () => { arrasto = false; alvoY = Math.round(alvoY / (Math.PI * 2)) * Math.PI * 2 + (op.livre ? Math.max(-.6, Math.min(.6, Math.sin(alvoY) * .6)) : 0); alvoX = 0; };
  tela.addEventListener("pointerdown", baixo); tela.addEventListener("pointermove", anda); tela.addEventListener("pointerup", solta); tela.addEventListener("pointercancel", solta);
  tela.addEventListener("pointerleave", () => { if (!arrasto) { alvoY = Math.round(alvoY / (Math.PI * 2)) * Math.PI * 2; alvoX = 0; } });

  let q = 0;
  const laco = () => {
    if (!vivo) return; q = requestAnimationFrame(laco);
    const d = Math.abs(alvoY - giroY) + Math.abs(alvoX - giroX) + Math.abs(impulso);
    if (!visivel || (!sujo && d < .0004)) return;
    sujo = false; giroY += (alvoY - giroY) * .09; giroX += (alvoX - giroX) * .09; impulso *= .9;
    const v = 1 - p;
    eixo.rotation.set(.05 + giroX + v * 1.22, giroY + impulso, 0);
    eixo.position.set(0, -.1 - v * 1.1, 2.2); 
    (sombra.material as T.MeshBasicMaterial).opacity = .5 * Math.max(0, p * 1.6 - .6) * (1 - Math.min(1, Math.abs(Math.sin(giroY)) * .5));
    rend.render(cena, cam);
  };
  q = requestAnimationFrame(laco);

  return {
    async mostrar(slug, cor) {
      const n = ++pedido;
      if (!guardados.has(slug)) guardados.set(slug, carregador.loadAsync(`/modelos/${slug}.glb`).then((g) => {
        const cx = new T.Group(); cx.add(g.scene); const b = new T.Box3().setFromObject(g.scene);
        g.scene.position.set(0, -(b.max.y + Math.max(b.min.y, -2.6)) / 2 + 0, 0); return cx;
      }));
      let g: T.Group;
      try { g = await guardados.get(slug)!; } catch (e) { guardados.delete(slug); throw e; }
      if (n !== pedido || !vivo) return;
      veste(g, cor);
      if (g !== atual) { if (atual) { eixo.remove(atual); impulso = -.9; } eixo.add(g); atual = g; }
      pintaLentes();
    },
    lente(l, s = 0) { tipo = l; sol = s; pintaLentes(); },
    chegada(v) { p = v; sujo = true; },
    destruir() {
      vivo = false; cancelAnimationFrame(q); ro.disconnect(); io.disconnect();
      cena.traverse((o) => { const m = o as T.Mesh; if (m.isMesh) m.geometry.dispose(); });
      tart.dispose(); cena.environment?.dispose(); rend.dispose();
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
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
  g.scale(4, 1); const r = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  r.addColorStop(0, "rgba(16,25,28,.62)"); r.addColorStop(.45, "rgba(16,25,28,.26)"); r.addColorStop(1, "rgba(16,25,28,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}
