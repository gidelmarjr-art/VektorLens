"use client";
import Image from "next/image";
import { Ligacao } from "@/components/base/Ligacao";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Cruz, Marca, Silhueta } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { MODELOS } from "@/lib/catalogo/catalogo";

export function Topo() {
  const { painel, abrir, itens, provar, pronto } = useLoja();
  const rota = usePathname();
  const home = rota === "/";
  const [passou, setPassou] = useState(!home);
  const [rolou, setRolou] = useState(false);
  const [nome, setNome] = useState(false); // o nome grande da hero já passou por baixo da barra: o pequeno toma o lugar dele
  const aberto = painel === "menu";
  const nav = useRef<HTMLElement>(null);
  const n = pronto ? itens.reduce((s, i) => s + i.quantidade, 0) : 0;

  useEffect(() => {
    const grande = home ? document.querySelector<HTMLElement>(".hero-marca") : null;
    let lim = 0;
    const mede = () => { lim = (document.querySelector<HTMLElement>(".hero")?.offsetHeight ?? 0) - 70; f(); };
    const f = () => {
      setRolou(scrollY > 4); setPassou(!home || scrollY > lim);
      setNome(!!grande && grande.getBoundingClientRect().bottom < 74);
    };
    mede(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", mede);
    return () => { removeEventListener("scroll", f); removeEventListener("resize", mede); };
  }, [home]);
  // fecha no instante da troca de página, junto com a dissolução; o clique num link não fecha antes para não abrir um buraco
  useLayoutEffect(() => { abrir(null); }, [rota, abrir]);
  useEffect(() => {
    if (!aberto) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && abrir(null);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [aberto, abrir]);

  return (
    <>
      <div className={`veu ${painel ? "sim" : ""} ${painel && !aberto ? "alto" : ""}`} onClick={() => abrir(null)} />
      <header className={`topo ${rolou ? "rolou" : ""} ${nome ? "nome" : ""} ${passou ? "passou" : ""} ${aberto ? "aberto" : ""}`}>
        <div className="topo-esq">
          <button className="botao-menu" aria-expanded={aberto} aria-controls="navegacao" onClick={() => abrir(aberto ? null : "menu")}>
            <span>{aberto ? "Fechar" : "Menu"}</span><Cruz />
          </button>
          <Ligacao href="/colecao" className="risco">Ver coleção</Ligacao>
        </div>
        <Ligacao href="/" className="topo-marca" aria-label="VektorLens, início" tabIndex={passou || nome || aberto ? 0 : -1}><Marca id="t" /></Ligacao>
        <div className="topo-dir">
          <button className="risco so-largo" onClick={() => provar(null)}>Agendar prova</button>
          <button className="risco" onClick={() => abrir("carrinho")}>Carrinho ({n})</button>
        </div>
      </header>
      <nav id="navegacao" ref={nav} className={`menu ${aberto ? "sim" : ""}`} aria-label="Principal" inert={!aberto}>
        <div className="menu-dentro" onClick={(e) => { if ((e.target as Element).closest("a")?.pathname === rota) abrir(null); }}>
          <Ligacao href="/colecao?lente=grau" className="menu-foto"><span>Armações de grau</span><Image src="/fotos/meridiano-ambar-perfil.jpg" alt="" width={600} height={600} sizes="340px" loading="eager" fetchPriority="low" /></Ligacao>
          <Ligacao href="/colecao?lente=solar" className="menu-foto"><span>Solares</span><Image src="/fotos/apice-preto-solar.jpg" alt="" width={600} height={600} sizes="340px" loading="eager" fetchPriority="low" /></Ligacao>
          <ul className="menu-modelos">
            {MODELOS.map((m) => <li key={m.slug}><Ligacao href={`/modelo/${m.slug}`}><Silhueta d={m.silhueta} />{m.nome}</Ligacao></li>)}
          </ul>
          <ul className="menu-links">
            <li><Ligacao href="/#montar">Montar o meu</Ligacao></li>
            <li><button onClick={() => provar(null)}>Agendar prova</button></li>
            <li><button onClick={() => abrir("receita")}>Como funciona o grau</button></li>
            <li><Ligacao href="/protocolo">Consultar protocolo</Ligacao></li>
            <li><Ligacao href="/privacidade">Privacidade</Ligacao></li>
          </ul>
        </div>
      </nav>
    </>
  );
}
