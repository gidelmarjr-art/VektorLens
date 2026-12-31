"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

let lenis: Lenis | null = null;
export const pausarRolagem = (p: boolean) => {
  if (lenis) p ? lenis.stop() : lenis.start();
  document.documentElement.classList.toggle("parado", p);
};
export const irPara = (alvo: string | number) => {
  if (lenis) lenis.scrollTo(alvo, { duration: 1.4 });
  else if (typeof alvo === "string") document.querySelector(alvo)?.scrollIntoView();
  else scrollTo(0, alvo);
};
/** fromTo com o estado inicial fixado já na montagem: dentro de timelines o GSAP só o aplica quando o trecho começa. */
export const entra = (tl: gsap.core.Timeline, alvo: gsap.TweenTarget, de: gsap.TweenVars, para: gsap.TweenVars, em: gsap.Position) => {
  gsap.set(alvo, de);
  return tl.fromTo(alvo, de, para, em);
};
export const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  useEffect(() => {
    // as medidas mudam quando fontes e imagens assentam
    const r = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(r);
    const h = location.hash;
    if (h) setTimeout(() => { r(); if (document.querySelector(h)) irPara(h); }, 350);
    else { lenis?.scrollTo(0, { immediate: true, force: true }); }
  }, [rota]);
  return null;
}
