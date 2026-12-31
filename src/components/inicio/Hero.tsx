"use client";
import { Ligacao } from "../Ligacao";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { entra, fimDaAbertura, irPara, jaNavegou, pausarRolagem, preso, semMovimento } from "../Rolagem";
import { Cruz, Letra, Marca } from "../Marca";

const N = 33;
const src = (i: number) => `/fotos/hero/${String(i).padStart(2, "0")}.webp`;
const CARTA = [[0], [1, 2], [3, 4, 5], [6, 7, 8, 9]]; // V / EK / TOR / LENS

/** Curva da abertura medida na referência: arranque lento, disparo no meio e pouso longo. */
const PTS = [[0, 0], [.09, .005], [.2, .03], [.276, .09], [.314, .13], [.353, .2], [.391, .29], [.43, .43], [.467, .57], [.505, .68], [.543, .76], [.581, .82], [.62, .86], [.657, .89], [.733, .94], [.85, .98], [1, 1]];
const abre = (t: number) => {
  let k = 1;
  while (k < PTS.length - 1 && PTS[k][0] < t) k++;
  const [a, va] = PTS[k - 1], [b, vb] = PTS[k];
  return va + (vb - va) * Math.min(1, Math.max(0, (t - a) / (b - a)));
};
let jaEntrou = false;

export function Hero() {
  const r = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const el = r.current!, cv = tela.current!, g = cv.getContext("2d")!;
    const parado = semMovimento();
    const quadros: (HTMLImageElement | undefined)[] = [];
    let alvo = (N - 1) / 2, atual = alvo, ultimo = -1;
    const pinta = () => {
      let i = Math.round(atual);
      // enquanto carrega, usa o quadro pronto mais próximo
      for (let d = 0; d < N && !quadros[i]; d++) i = quadros[Math.round(atual) - d] ? Math.round(atual) - d : quadros[Math.round(atual) + d] ? Math.round(atual) + d : i;
      if (i === ultimo || !quadros[i]) return;
      ultimo = i; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(quadros[i]!, 0, 0, cv.width, cv.height);
    };
    const carrega = (i: number) => new Promise<void>((ok) => {
      const im = new Image(); im.src = src(i);
      im.decode().then(() => { quadros[i] = im; }).catch(() => {}).finally(() => { ultimo = -1; pinta(); ok(); });
    });
    const central = carrega((N - 1) / 2);
    if (!parado) central.then(async () => { for (const passo of [8, 4, 2, 1]) await Promise.all([...Array(N).keys()].filter((i) => i % passo === 0 && !quadros[i]).map(carrega)); });

    const toque = matchMedia("(hover: none)").matches;
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") alvo = (e.clientX / innerWidth) * (N - 1); };
    const tique = (t: number) => {
      if (toque) alvo = (N - 1) / 2 + Math.sin(t * .55) * 9;
      if (Math.abs(alvo - atual) < .01) return;
      atual += (alvo - atual) * .085; pinta();
    };
    if (!parado) { addEventListener("pointermove", move); gsap.ticker.add(tique); }

    // o conteúdo escurece conforme sobe
    gsap.to(".hero-sombra", { opacity: .5, ease: "none", scrollTrigger: { trigger: el, start: () => `${innerHeight * .39} top`, end: "bottom top", scrub: preso() } });

    const fim = () => { el.classList.remove("entrando"); document.querySelector<HTMLElement>(".topo")?.style.removeProperty("opacity"); el.querySelector<HTMLElement>(".janela")!.style.removeProperty("clip-path"); jaEntrou = true; pausarRolagem(false); fimDaAbertura(); };
    if (parado || jaEntrou || jaNavegou() || scrollY > 40 || location.hash) { fim(); }
    else {
      pausarRolagem(true);
      // recorte escrito só na janela: uma variável herdada recalcularia o estilo de tudo que está dentro dela
      const j = el.querySelector<HTMLElement>(".janela")!, ab = { p: 0 };
      const recorta = () => { const q = 1 - ab.p; j.style.clipPath = `inset(${q * 50}svh ${q * 50}% calc(100% - ${50 + ab.p * 50}svh))`; };
      const tl = gsap.timeline({ onComplete: fim });
      gsap.set(".carta", { visibility: "visible" });
      tl.to(".carta-cruz", { scale: 0, rotation: 90, duration: .22, ease: "power2.in" }, .5);
      entra(tl, document.querySelector(".topo"), { opacity: 0 }, { opacity: 1, duration: .3, ease: "none" }, 2.62);
      entra(tl, ".carta svg", { yPercent: 130 }, { yPercent: 0, duration: .55, ease: "power3.out", stagger: (i) => [0, .1, .1, .2, .2, .2, .3, .3, .3, .3][i] }, .6);
      entra(tl, ".carta", { filter: "blur(7px)" }, { filter: "blur(0px)", duration: .7, ease: "power2.out" }, .85);
      tl.to(ab, { p: 1, duration: 1.75, ease: abre, onUpdate: recorta }, 1.53);
      entra(tl, ".hero-oculos", { scale: .75, y: () => -innerHeight * .1 }, { scale: 1, y: 0, duration: 1.69, ease: abre }, 1.53);
      entra(tl, ".hero-marca [data-letra]", { y: 112 }, { y: 0, duration: 1.05, ease: "power4.out", stagger: .045 }, 2.12);
      entra(tl, ".hero-linha", { y: 42.5, opacity: 0 }, { y: 0, opacity: 1, duration: 1.5, ease: "power3.out" }, 2.63);
      entra(tl, ".hero-acoes", { scale: .9 }, { scale: 1, duration: 1.86, ease: abre }, 1.55);
      entra(tl, ".hero h1 .pal > span", { yPercent: 115 }, { yPercent: 0, duration: .9, ease: "power3.out", stagger: .05 }, 3.3);
      entra(tl, ".hero-sub .pal > span", { yPercent: 115 }, { yPercent: 0, duration: .8, ease: "power3.out", stagger: .02 }, 3.45);
    }
    return () => { removeEventListener("pointermove", move); gsap.ticker.remove(tique); pausarRolagem(false); };
  }, { scope: r });

  const palavras = (t: string) => t.split(" ").map((p, i) => <span className="pal" key={i}><span>{p}</span>{" "}</span>);
  return (
    <section className="hero entrando" ref={r}>
      <noscript><style>{`.hero .janela{clip-path:none!important}.hero .carta-cruz{display:none}.topo{opacity:1!important}`}</style></noscript>
      <Cruz className="carta-cruz" />
      <div className="carta" aria-hidden>
        {CARTA.map((l, k) => <div key={k}>{l.map((i) => <span key={i}><Letra i={i} /></span>)}</div>)}
      </div>
      <div className="janela">
        <div className="hero-fundo" />
        <Marca className="hero-marca" id="h" animada />
        <div className="hero-linha"><p>Coleção 01<br />Dez armações</p><p>Óculos inteligentes</p></div>
        <div className="hero-oculos"><canvas ref={tela} width={2000} height={900} role="img" aria-label="Modelo Eixo em acetato preto, virando para acompanhar o cursor" /></div>
        <div className="hero-sombra" />
        <div className="hero-fixo">
          <h1>{palavras("O mundo em foco, as mãos livres")}</h1>
          <p className="hero-sub">{palavras("Óculos que tocam música, respondem perguntas e traduzem conversas.")}</p>
          <div className="hero-acoes">
            <a className="botao claro" href="#montar" onClick={(e) => { e.preventDefault(); irPara("#montar"); }}>Montar o meu</a>
            <Ligacao className="risco" href="/colecao">Ver os dez modelos</Ligacao>
          </div>
        </div>
      </div>
    </section>
  );
}
