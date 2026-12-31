"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { entra, fimDaAbertura, irPara, jaNavegou, pausarRolagem, preso, semMovimento } from "@/components/base/Rolagem";
import { Cruz, Letra, Marca } from "@/components/base/Marca";
import { abreMontagem, leveParaMontagem, type Montagem } from "@/lib/abertura/montagem";
import { marcaAbertura, mereceAbertura, quandoAparecer, recarregou } from "@/lib/abertura/visita";
import filmes from "@/lib/abertura/filmes.json";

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

/** A montagem (estudio/montagem.py): quando cada parte entra, e quando a hero começa a se abrir atrás do óculos, em segundos da coreografia. */
const PARTES: [number, string][] = [[.5, "Placa, bateria e som"], [1.72, "Tampa e parafusos"], [2.3, "Lentes"], [2.95, "Hastes e dobradiças"]];
const JANELA = 3.62;
/** O filme passa a coreografia nesta velocidade; o mesmo valor de RITMO em estudio/montagem.py. */
const RITMO = 1.2;
/** Até quando esperar o filme, contado de quando a pessoa chegou (ms). Depois disso entra a abertura curta. */
const ESPERA = 7000;
/** A versão no endereço faz o navegador buscar o filme de novo sempre que ele muda. */
const filme = (nome: keyof typeof filmes) => `/montagem/${nome}.mp4?v=${filmes[nome]}`;

export function Hero() {
  const r = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const pular = useRef(() => {});

  useGSAP((ctx) => {
    let morto = false, encerra = () => {};
    // o que nasce depois do download ainda pertence a este componente: entra no mesmo contexto e some com ele
    const contexto = (f: () => void) => { ctx.add(f); };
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
      im.decode().then(() => { quadros[i] = im; }).catch(() => {}).finally(() => { if (ultimo !== Math.round(atual)) { ultimo = -1; pinta(); } ok(); });
    });
    const central = carrega((N - 1) / 2);
    let antes: Promise<unknown> = Promise.resolve(); // o filme da abertura vem primeiro: os outros quadros esperam para não disputar a conexão

    const toque = matchMedia("(hover: none)").matches;
    // quantos quadros o óculos pode virar para cada lado sem a haste sair da tela: todos na tela larga, menos quando o quadro passa dela
    let volta = (N - 1) / 2;
    const mede = () => { const r = cv.offsetWidth / document.documentElement.clientWidth; volta = r <= 1 ? (N - 1) / 2 : Math.max(5, Math.min((N - 1) / 2, 6 + (.98 / r - .73) / .0345)); };
    mede(); addEventListener("resize", mede);
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") alvo = (N - 1) / 2 + (e.clientX / innerWidth * 2 - 1) * volta; };
    let livre = false, embalo = 0; // o óculos só passa a seguir o cursor depois da abertura, e pega embalo aos poucos
    const tique = (t: number) => {
      if (!livre) return;
      if (toque) alvo = (N - 1) / 2 + Math.sin(t * .55) * Math.min(9, volta);
      if (Math.abs(alvo - atual) < .01) return;
      embalo = Math.min(1, embalo + .018); atual += (alvo - atual) * .085 * embalo; pinta();
    };
    if (!parado) { addEventListener("pointermove", move); gsap.ticker.add(tique); }

    // o conteúdo escurece conforme sobe
    gsap.to(".hero-sombra", { opacity: .5, ease: "none", scrollTrigger: { trigger: el, start: () => `${innerHeight * .39} top`, end: "bottom top", scrub: preso() } });

    const fim = () => { el.classList.remove("entrando", "viva"); document.querySelector<HTMLElement>(".topo")?.style.removeProperty("opacity"); el.querySelector<HTMLElement>(".janela")!.style.removeProperty("clip-path"); jaEntrou = livre = true; pausarRolagem(false); fimDaAbertura(); };
    const porDentro = jaNavegou();
    if (parado || jaEntrou || location.hash || !mereceAbertura(porDentro)) {
      fim();
      if (!parado && !porDentro && recarregou()) gsap.from(el.querySelector(".janela"), { opacity: 0, duration: .5, ease: "power2.out", clearProps: "opacity" });
    } else {
      const daqui = porDentro || document.hidden; // o prazo do filme conta do começo da página, menos para quem chega depois
      scrollTo(0, 0); pausarRolagem(true); // quem rolou antes de a página acordar também começa pelo topo
      // recorte escrito só na janela: uma variável herdada recalcularia o estilo de tudo que está dentro dela
      const j = el.querySelector<HTMLElement>(".janela")!, ab = { p: 0 };
      el.classList.add("viva"); // a abertura assumiu: a trava do CSS, que revela a página sozinha, não precisa mais agir
      const recorta = () => { const q = 1 - ab.p; j.style.clipPath = `inset(${q * 50}svh ${q * 50}% calc(100% - ${50 + ab.p * 50}svh))`; };
      const tl = gsap.timeline({ paused: true, onComplete: fim });
      /** A janela se abre em t0 e o resto da hero entra no ritmo dela. */
      const janela = (t0: number, comOculos: boolean) => {
        tl.to(ab, { p: 1, duration: 1.75, ease: abre, onUpdate: recorta }, t0);
        if (comOculos) entra(tl, ".hero-oculos", { scale: .75, y: () => -innerHeight * .1 }, { scale: 1, y: 0, duration: 1.69, ease: abre }, t0);
        entra(tl, ".hero-chao", { opacity: 0 }, { opacity: 1, duration: 1.3, ease: "power1.inOut" }, t0 + .45);
        entra(tl, ".hero-acoes", { scale: .9 }, { scale: 1, duration: 1.86, ease: abre }, t0 + .02);
        entra(tl, ".hero-marca [data-letra]", { y: 112 }, { y: 0, duration: 1.05, ease: "power4.out", stagger: .045 }, t0 + .59);
        entra(tl, document.querySelector(".topo"), { opacity: 0 }, { opacity: 1, duration: .3, ease: "none" }, t0 + 1.09);
        entra(tl, ".hero-linha", { y: 42.5, opacity: 0 }, { y: 0, opacity: 1, duration: 1.5, ease: "power3.out" }, t0 + 1.1);
        entra(tl, ".hero h1 .pal > span", { yPercent: 115 }, { yPercent: 0, duration: .9, ease: "power3.out", stagger: .05 }, t0 + 1.77);
        entra(tl, ".hero-sub .pal > span", { yPercent: 115 }, { yPercent: 0, duration: .8, ease: "power3.out", stagger: .02 }, t0 + 1.92);
      };
      /** Abertura curta: as letras no lugar do óculos. Entra em cena quando o vídeo não pode tocar ou demora demais. */
      const curta = () => {
        marcaAbertura();
        gsap.set(".carta", { visibility: "visible" });
        tl.to(".carta-cruz", { scale: 0, rotation: 90, duration: .22, ease: "power2.in" }, .5);
        entra(tl, ".carta svg", { yPercent: 130 }, { yPercent: 0, duration: .55, ease: "power3.out", stagger: (i) => [0, .1, .1, .2, .2, .2, .3, .3, .3, .3][i] }, .6);
        entra(tl, ".carta", { filter: "blur(7px)" }, { filter: "blur(0px)", duration: .7, ease: "power2.out" }, .85);
        janela(1.53, true); tl.play();
      };
      /** Abertura completa: o óculos se monta diante da página escura e a hero se abre atrás dele. */
      const completa = (m: Montagem) => {
        const caixa = el.querySelector<HTMLElement>(".montagem")!, oculos = el.querySelector<HTMLElement>(".hero-oculos")!;
        const legendas = gsap.utils.toArray<HTMLElement>(".montagem-legenda span", el);
        let trocou = false, rolou = 0, dedo = 0;
        marcaAbertura();
        gsap.set(caixa, { visibility: "visible" }); gsap.set(oculos, { opacity: 0 });
        gsap.to(".montagem-fundo", { opacity: 1, duration: 1.1, ease: "power2.out" });
        gsap.to(".carta-cruz", { scale: 0, rotation: 90, duration: .3, ease: "power2.in" });
        gsap.to(".montagem-pular", { opacity: 1, duration: .5, delay: .7 });
        janela(0, false); tl.timeScale(RITMO); // a hero se abre no passo do filme: as duas pousam juntas
        // o último quadro do vídeo é o quadro central da hero: um sai e o outro entra no mesmo instante, sem ninguém ver.
        // Só quem pula a abertura vê os dois se cruzarem, porque aí as poses são diferentes
        const troca = async (dura: number) => {
          if (trocou) return; trocou = true;
          solta(); await central; if (morto) return;
          const limpa = () => { gsap.ticker.remove(quadro); m.fecha(); gsap.set([caixa, ".montagem-fundo"], { display: "none" }); oculos.style.removeProperty("opacity"); };
          if (!dura) return limpa();
          gsap.to(".montagem-pular, .montagem-legenda", { opacity: 0, duration: .2 });
          gsap.to(oculos, { opacity: 1, duration: dura, ease: "none" });
          gsap.to(m.tela, { opacity: 0, duration: dura, ease: "none", onComplete: limpa });
        };
        const quadro = () => {
          m.pinta(); const t = m.video.currentTime * RITMO;
          legendas.forEach((l, i) => { const fimL = PARTES[i + 1]?.[0] ?? JANELA + .1; l.dataset.vez = t < PARTES[i][0] ? "antes" : t < fimL ? "agora" : "depois"; });
          if (t >= JANELA && tl.paused()) { tl.play(); gsap.to(".montagem-pular", { opacity: 0, duration: .25 }); }
          if (m.video.ended) troca(0);
        };
        const pula = () => { if (trocou) return; tl.timeScale(1.7).play(); troca(.45); };
        const tecla = (e: KeyboardEvent) => { if (["Escape", "Enter", " ", "ArrowDown", "PageDown", "End"].includes(e.key)) pula(); };
        // só um gesto decidido pula: um esbarrão na roda ou o embalo da página anterior, não
        const roda = (e: WheelEvent) => { if (m.video.currentTime > .6 && (rolou += Math.abs(e.deltaY)) > 200) pula(); };
        const pousa = (e: TouchEvent) => { dedo = e.touches[0].clientY; }, arrasta = (e: TouchEvent) => { if (Math.abs(e.touches[0].clientY - dedo) > 40) pula(); };
        const solta = () => { removeEventListener("wheel", roda); removeEventListener("touchstart", pousa); removeEventListener("touchmove", arrasta); removeEventListener("keydown", tecla); };
        addEventListener("wheel", roda, { passive: true }); addEventListener("touchstart", pousa, { passive: true }); addEventListener("touchmove", arrasta, { passive: true }); addEventListener("keydown", tecla);
        pular.current = pula; gsap.ticker.add(quadro);
        encerra = () => { solta(); gsap.ticker.remove(quadro); m.fecha(); };
      };
      const desiste = new AbortController(); encerra = () => desiste.abort();
      antes = quandoAparecer().then(async () => {
        if (morto) return;
        const alta = matchMedia("(max-width: 600px)").matches, resta = Math.max(2000, ESPERA - (daqui ? 0 : performance.now()));
        const m = leveParaMontagem() ? await abreMontagem(el.querySelector<HTMLElement>(".montagem")!, (leve) => filme(alta ? "alta" : leve ? "leve" : "larga"), resta, desiste.signal) : null;
        if (morto) m?.fecha(); else contexto(m ? () => completa(m) : curta);
      });
    }
    if (!parado) Promise.all([central, antes]).then(async () => { for (const passo of [8, 4, 2, 1]) { if (morto) return; await Promise.all([...Array(N).keys()].filter((i) => i % passo === 0 && !quadros[i]).map(carrega)); } });
    return () => { morto = true; encerra(); removeEventListener("pointermove", move); removeEventListener("resize", mede); gsap.ticker.remove(tique); pausarRolagem(false); };
  }, { scope: r });

  const palavras = (t: string) => t.split(" ").map((p, i) => <span className="pal" key={i}><span>{p}</span>{" "}</span>);
  return (
    <section className="hero entrando" ref={r}>
      {/* só no HTML da primeira visita: em navegação interna não há abertura para adiantar */}
      {typeof window === "undefined" && [false, true].map((alta) => (
        <link key={String(alta)} rel="preload" as="fetch" crossOrigin="anonymous" fetchPriority="high" href={filme(alta ? "alta" : "larga")} media={`(prefers-reduced-motion: no-preference) and (${alta ? "max-width: 600px" : "min-width: 601px"})`} />
      ))}
      <noscript><style>{`.hero .janela{clip-path:none!important}.hero .carta-cruz,.hero .montagem{display:none}.topo{opacity:1!important}`}</style></noscript>
      <Cruz className="carta-cruz" />
      <div className="carta" aria-hidden>
        {CARTA.map((l, k) => <div key={k}>{l.map((i) => <span key={i}><Letra i={i} /></span>)}</div>)}
      </div>
      <div className="montagem-fundo" aria-hidden />
      <div className="montagem">
        <p className="montagem-legenda" aria-hidden>{PARTES.map(([, nome]) => <span key={nome} data-vez="antes">{nome}</span>)}</p>
        <button className="montagem-pular risco" type="button" onClick={() => pular.current()}>Pular abertura</button>
      </div>
      <div className="janela">
        <div className="hero-fundo" />
        <Marca className="hero-marca" id="h" animada />
        <div className="hero-linha"><p>Coleção 01<br />Quinze armações</p><p>Óculos inteligentes</p></div>
        <img className="hero-chao" src="/fotos/hero/sombra.webp" alt="" width={720} height={421} />
        <div className="hero-oculos"><canvas ref={tela} width={2000} height={900} role="img" aria-label="Modelo Eixo em acetato preto, virando para acompanhar o cursor" /><noscript><img src={src((N - 1) / 2)} alt="Modelo Eixo em acetato preto" /></noscript></div>
        <div className="hero-sombra" />
        <div className="hero-fixo">
          <h1>{palavras("O mundo em foco, as mãos livres")}</h1>
          <p className="hero-sub">{palavras("Óculos que tocam música, respondem perguntas e traduzem conversas.")}</p>
          <div className="hero-acoes">
            <a className="botao claro" href="#montar" onClick={(e) => { e.preventDefault(); irPara("#montar"); }}>Montar o meu</a>
            <Ligacao className="risco" href="/colecao">Ver os quinze modelos</Ligacao>
          </div>
        </div>
      </div>
    </section>
  );
}
