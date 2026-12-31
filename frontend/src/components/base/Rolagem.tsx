"use client";
import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

let lenis: Lenis | null = null, navegou = false, primeira: string | null = null;
export const jaNavegou = () => navegou;
export const pausarRolagem = (p: boolean) => {
  if (lenis) p ? lenis.stop() : lenis.start();
  document.documentElement.classList.toggle("parado", p);
};
const suave = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const irPara = (alvo: string | number) => {
  const e = typeof alvo === "string" ? document.querySelector(alvo) : null, y = typeof alvo === "number" ? alvo : e ? e.getBoundingClientRect().top + scrollY : scrollY;
  if (lenis) lenis.scrollTo(y, { duration: Math.min(2.2, 1 + Math.abs(y - scrollY) / 5000), easing: suave });
  else scrollTo(0, y);
};
/** fromTo com o estado inicial fixado já na montagem: dentro de timelines o GSAP só o aplica quando o trecho começa. */
export const entra = (tl: gsap.core.Timeline, alvo: gsap.TweenTarget, de: gsap.TweenVars, para: gsap.TweenVars, em: gsap.Position) => {
  gsap.set(alvo, de);
  return tl.fromTo(alvo, de, para, em);
};
export const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** No toque a rolagem é a do aparelho, em degraus; um pequeno atraso alisa o que anda preso a ela. */
export const preso = (): true | number => (matchMedia("(hover: none)").matches ? .45 : true);

/** Resolve quando a abertura terminou (ou não existe nesta página). É a deixa para adiantar trabalho pesado. */
let avisa = () => {};
const abertura = new Promise<void>((ok) => { avisa = ok; });
export const fimDaAbertura = () => avisa();
export const depoisDaAbertura = () => (document.querySelector(".hero.entrando") ? abertura : Promise.resolve());

export function Rolagem() {
  const rota = usePathname();
  useEffect(() => {
    if (semMovimento()) return;
    lenis = new Lenis({ lerp: 0.12 });
    if (document.documentElement.classList.contains("parado")) lenis.stop(); // a abertura já pediu a pausa
    lenis.on("scroll", ScrollTrigger.update);
    const t = (s: number) => lenis?.raf(s * 1000);
    gsap.ticker.add(t);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(t); lenis?.destroy(); lenis = null; };
  }, []);
  useLayoutEffect(() => {
    // roda junto com a troca de página, antes de ela ser pintada; em voltar/avançar vale a posição que o navegador devolveu
    if (primeira === null) primeira = rota; else if (primeira !== rota) navegou = true;
    if (!navegou || location.hash) return;
    const inicio = rota === "/"; // o início guarda a própria posição (ver COMECA_NO_TOPO); nas outras páginas quem lembra é o navegador
    ScrollTrigger.clearScrollMemory(inicio ? "manual" : "auto");
    const y = !voltando ? 0 : inicio ? noInicio : scrollY;
    if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } else if (inicio) scrollTo(0, y);
    // voltar e avançar não passam pela dissolução do React: a página ao menos não pisca
    if (voltando && !semMovimento()) document.querySelector("main")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
  }, [rota]);
  useEffect(() => {
    // as medidas mudam quando fontes e imagens assentam
    const r = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(r);
    const h = location.hash; let t = 0;
    if (h.length > 1 && !voltando) t = window.setTimeout(() => { r(); if (document.getElementById(h.slice(1))) irPara(h); }, 350);
    voltando = false;
    return () => clearTimeout(t);
  }, [rota]);
  return null;
}
let voltando = false, noInicio = 0;
if (typeof window !== "undefined") {
  addEventListener("popstate", () => { voltando = true; });
  addEventListener("scroll", () => { if (location.pathname === "/" && !voltando) noInicio = scrollY; }, { passive: true });
}
