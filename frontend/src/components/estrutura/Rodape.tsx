"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { useEffect, useRef } from "react";
import { Cruz, Marca } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { semMovimento } from "@/components/base/Rolagem";

export function Rodape() {
  const { provar, abrir } = useLoja();
  const r = useRef<HTMLElement>(null);
  useEffect(() => {
    // a luz sobre a gravação segue o cursor; sem cursor, atravessa sozinha
    const el = r.current!; if (semMovimento()) return;
    const [veu, sombra, luz] = [".g-veu", ".g-sombra", ".g-luz"].map((s) => el.querySelector<HTMLElement>(s)!);
    let x = .3, y = .4, ax = x, ay = y, id = 0, vis = false, solto = true, antes = 0, w = 0, h = 0;
    const mede = () => { w = el.offsetWidth; h = el.offsetHeight; };
    const mv = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const b = el.getBoundingClientRect(); x = (e.clientX - b.x) / b.width; y = (e.clientY - b.y) / b.height; solto = false; }, sai = () => { solto = true; };
    const f = (t: number) => {
      if (!vis) return; id = requestAnimationFrame(f);
      if (solto) { x = .5 + Math.sin(t * .00045) * .42; y = .46 + Math.cos(t * .0006) * .1; }
      const k = 1 - Math.exp(-Math.min(60, t - antes) * .0045); antes = t; ax += (x - ax) * k; ay += (y - ay) * k;
      // só transform: o navegador desloca camadas prontas em vez de repintar o rodapé
      const dx = (.5 - ax) * 5, dy = (.5 - ay) * 5;
      veu.style.transform = `translate3d(${ax * w}px, ${ay * h}px, 0)`;
      sombra.style.transform = `translate3d(${dx * -.55}px, ${dy * -.55 - 1}px, 0)`; luz.style.transform = `translate3d(${dx * .5}px, ${dy * .5 + 1}px, 0)`;
    };
    const ro = new ResizeObserver(mede); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(id); if (vis) { mede(); id = requestAnimationFrame(f); } }); io.observe(el);
    el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", sai);
    return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", sai); };
  }, []);
  return (
    <footer className="rodape" ref={r}>
      {/* de baixo para cima: contorno claro, véu com a luz, grão do fundo, sombra e corpo das letras */}
      <div className="gravado" aria-hidden><Marca id="g2" className="g-luz" /><img className="g-veu" src="/veu.webp" alt="" width={512} height={512} loading="lazy" /><i className="g-grao" /><Marca id="g1" className="g-sombra" /><Marca id="g3" className="g-corpo" /></div>
      <div className="rod-topo">
        <form action="/protocolo" className="rod-busca"><label htmlFor="rod-c">Consultar protocolo</label><div><input id="rod-c" name="c" placeholder="P-XXXXX-XXXXX" autoComplete="off" autoCapitalize="characters" maxLength={13} required /><button className="botao claro">Consultar</button></div></form>
        <Cruz />
      </div>
      <div className="rod-baixo">
        <ul><li><Ligacao href="/colecao">Coleção</Ligacao></li><li><Ligacao href="/#montar">Montar o meu</Ligacao></li><li><Ligacao href="/pedido">Pedido</Ligacao></li></ul>
        <ul><li><button onClick={() => provar(null)}>Agendar prova</button></li><li><button onClick={() => abrir("receita")}>Como funciona o grau</button></li><li><Ligacao href="/protocolo">Protocolo</Ligacao></li></ul>
        <ul><li><Ligacao href="/privacidade">Privacidade</Ligacao></li><li><Ligacao href="/painel">Painel da equipe</Ligacao></li></ul>
        <p>© {new Date().getFullYear()} VektorLens</p>
      </div>
    </footer>
  );
}
