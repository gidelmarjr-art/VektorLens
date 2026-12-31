"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Cruz, Marca, Silhueta } from "./Marca";
import { useLoja } from "./Loja";
import { MODELOS } from "@/lib/catalogo";

export function Topo() {
  const { painel, abrir, itens, provar, pronto } = useLoja();
  const rota = usePathname();
  const home = rota === "/";
  const [passou, setPassou] = useState(!home);
  const [desceu, setDesceu] = useState(false);
  const aberto = painel === "menu";
  const nav = useRef<HTMLElement>(null);
  const n = pronto ? itens.reduce((s, i) => s + i.quantidade, 0) : 0;

  useEffect(() => {
    let y0 = scrollY;
    const f = () => {
      const lim = home ? (document.querySelector<HTMLElement>(".hero")?.offsetHeight ?? 0) - 80 : 8;
      setPassou(!home || scrollY > lim);
      if (Math.abs(scrollY - y0) > 6) { setDesceu(scrollY > y0 && scrollY > (home ? lim : 200)); y0 = scrollY; }
    };
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, [home]);
  useEffect(() => { abrir(null); }, [rota, abrir]);
  useEffect(() => {
    if (!aberto) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && abrir(null);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [aberto, abrir]);

  return (
    <>
      <div className={`veu ${aberto ? "sim" : ""}`} onClick={() => abrir(null)} />
      <header className={`topo ${passou ? "passou" : ""} ${desceu && !aberto ? "desceu" : ""} ${aberto ? "aberto" : ""}`}>
        <div className="topo-esq">
          <button className="botao-menu" aria-expanded={aberto} aria-controls="navegacao" onClick={() => abrir(aberto ? null : "menu")}>
            <span>{aberto ? "Fechar" : "Menu"}</span><Cruz />
          </button>
          <Link href="/colecao" className="risco">Ver coleção</Link>
        </div>
        <Link href="/" className="topo-marca" aria-label="VektorLens, início" tabIndex={passou || aberto ? 0 : -1}><Marca id="t" /></Link>
        <div className="topo-dir">
          <button className="risco so-largo" onClick={() => provar(null)}>Agendar prova</button>
          <button className="risco" onClick={() => abrir("carrinho")}>Carrinho ({n})</button>
        </div>
      </header>
      <nav id="navegacao" ref={nav} className={`menu ${aberto ? "sim" : ""}`} aria-label="Principal" inert={!aberto}>
        <div className="menu-dentro">
          <Link href="/colecao?lente=grau" className="menu-foto"><span>Armações de grau</span><Image src="/fotos/meridiano-ambar-perfil.jpg" alt="" width={600} height={600} sizes="340px" loading="eager" fetchPriority="low" /></Link>
          <Link href="/colecao?lente=solar" className="menu-foto"><span>Solares</span><Image src="/fotos/apice-preto-solar.jpg" alt="" width={600} height={600} sizes="340px" loading="eager" fetchPriority="low" /></Link>
          <ul className="menu-modelos">
            {MODELOS.map((m) => <li key={m.slug}><Link href={`/modelo/${m.slug}`}><Silhueta d={m.silhueta} />{m.nome}</Link></li>)}
          </ul>
          <ul className="menu-links">
            <li><Link href="/#montar">Montar o meu</Link></li>
            <li><button onClick={() => provar(null)}>Agendar prova</button></li>
            <li><button onClick={() => abrir("receita")}>Como funciona o grau</button></li>
            <li><Link href="/protocolo">Consultar protocolo</Link></li>
            <li><Link href="/privacidade">Privacidade</Link></li>
          </ul>
        </div>
      </nav>
    </>
  );
}
