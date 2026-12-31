"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Cruz, Marca } from "./Marca";
import { useLoja } from "./Loja";
import { semMovimento } from "./Rolagem";

export function Rodape() {
  const { provar, abrir } = useLoja();
  const r = useRef<HTMLElement>(null);
  useEffect(() => {
    // a luz sobre a gravação segue o cursor; sem cursor, atravessa sozinha
    const el = r.current!; if (semMovimento()) return;
    let x = .3, y = .4, ax = x, ay = y, id = 0, vis = false, solto = true;
    const mv = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const b = el.getBoundingClientRect(); x = (e.clientX - b.x) / b.width; y = (e.clientY - b.y) / b.height; solto = false; }, sai = () => { solto = true; };
    const f = (t: number) => {
      if (!vis) return; id = requestAnimationFrame(f);
      if (solto) { x = .5 + Math.sin(t * .00045) * .42; y = .46 + Math.cos(t * .0006) * .1; }
      ax += (x - ax) * .07; ay += (y - ay) * .07; el.style.setProperty("--x", `${ax * 100}%`); el.style.setProperty("--y", `${ay * 100}%`);
      el.style.setProperty("--dx", String((.5 - ax) * 5)); el.style.setProperty("--dy", String((.5 - ay) * 5));
    };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; cancelAnimationFrame(id); if (vis) id = requestAnimationFrame(f); }); io.observe(el);
    el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", sai);
    return () => { cancelAnimationFrame(id); io.disconnect(); el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", sai); };
  }, []);
  return (
    <footer className="rodape" ref={r}>
      <div className="rod-topo">
        <form action="/protocolo" className="rod-busca"><label htmlFor="rod-c">Consultar protocolo</label><div><input id="rod-c" name="c" placeholder="P-XXXXX-XXXXX" autoComplete="off" autoCapitalize="characters" maxLength={13} required /><button className="botao claro">Consultar</button></div></form>
        <Cruz />
      </div>
      <div className="gravado" aria-hidden><Marca id="g1" className="g-sombra" /><Marca id="g2" className="g-luz" /><Marca id="g3" className="g-corpo" /></div>
      <div className="rod-baixo">
        <ul><li><Link href="/colecao">Coleção</Link></li><li><Link href="/#montar">Montar o meu</Link></li><li><Link href="/pedido">Pedido</Link></li></ul>
        <ul><li><button onClick={() => provar(null)}>Agendar prova</button></li><li><button onClick={() => abrir("receita")}>Como funciona o grau</button></li><li><Link href="/protocolo">Protocolo</Link></li></ul>
        <ul><li><Link href="/privacidade">Privacidade</Link></li><li><Link href="/painel">Painel da equipe</Link></li></ul>
        <p>© {new Date().getFullYear()} VektorLens</p>
      </div>
    </footer>
  );
}
