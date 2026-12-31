"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Cena } from "@/lib/cena3d";
import { CORES, foto, LENTES, modeloDe, MODELOS, ORDEM_LENTES, reais, type Lente, type Slug } from "@/lib/catalogo";
import { CAPA, CORES_DE } from "@/lib/capa";
import { Silhueta } from "./Marca";
import { useLoja } from "./Loja";

/** Configurador 3D: usado na página inicial (com troca de modelo) e na página do produto (modelo fixo). */
export function Montador({ fixo, cenaRef, children }: { fixo?: Slug; cenaRef?: (c: Cena | null) => void; children?: ReactNode }) {
  const { preco, por, provar } = useLoja();
  const tela = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Cena | null>(null);
  const [slug, setSlug] = useState<Slug>(fixo ?? "eixo");
  const [cor, setCor] = useState(CAPA[fixo ?? "eixo"]);
  const [lente, setLente] = useState<Lente>("transparente");
  const [sol, setSol] = useState(0);
  const [estado, setEstado] = useState<"espera" | "pronto" | "sem3d">("espera");
  const m = modeloDe(slug)!, k = MODELOS.findIndex((x) => x.slug === slug), valor = preco(slug, lente);
  const agora = useRef({ slug, cor, lente, sol }); agora.current = { slug, cor, lente, sol };

  useEffect(() => {
    let vivo = true;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      try {
        const { criarCena } = await import("@/lib/cena3d");
        if (!vivo || !tela.current) return;
        const c = criarCena(tela.current, { livre: !!fixo }); cena.current = c; cenaRef?.(c);
        c.lente(agora.current.lente, agora.current.sol);
        await c.mostrar(agora.current.slug, agora.current.cor);
        if (vivo) setEstado("pronto");
      } catch (err) { console.warn("3D indisponível", err); if (vivo) setEstado("sem3d"); }
    }, { rootMargin: "900px" });
    io.observe(tela.current!);
    return () => { vivo = false; io.disconnect(); cena.current?.destruir(); cena.current = null; cenaRef?.(null); };
    // a cena nasce uma vez por montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { cena.current?.mostrar(slug, cor).catch(() => setEstado("sem3d")); }, [slug, cor]);
  useEffect(() => { cena.current?.lente(lente, sol); }, [lente, sol]);

  const troca = (d: number) => { const n = MODELOS[(k + d + MODELOS.length) % MODELOS.length].slug; setSlug(n); setCor(CAPA[n]); };
  return (
    <div className={`montador ${estado}`}>
      <div className="palco">
        <canvas ref={tela} role="img" aria-label={`${m.nome} em ${CORES[cor].nome.toLowerCase()}, lente ${LENTES[lente].nome.toLowerCase()}. Arraste para girar.`} />
        {estado === "sem3d" && <Image src={foto(slug, cor, "frente")} alt={m.nome} fill sizes="100vw" />}
        {lente === "foto" && <label className="sol"><span>Dentro de casa</span><input type="range" min={0} max={100} value={sol * 100} aria-label="Intensidade do sol" onChange={(e) => setSol(+e.target.value / 100)} /><span>No sol</span></label>}
      </div>
      {children}
      <div className="controles">
        <div className="grupo"><h3>Armação</h3>
          <div className="cartoes">
            {!fixo && (
              <div className="cartao estilo"><strong>Modelo</strong><small aria-live="polite">{m.nome}</small>
                <div><button aria-label="Modelo anterior" onClick={() => troca(-1)}>‹</button><Silhueta d={m.silhueta} /><button aria-label="Próximo modelo" onClick={() => troca(1)}>›</button></div></div>
            )}
            <div className="cartao" role="radiogroup" aria-label="Cor"><strong>Cor</strong><small>{CORES[cor].nome}</small>
              <div className="bolas">{CORES_DE[slug].map((c) => <button key={c} role="radio" aria-checked={c === cor} aria-label={CORES[c].nome} onClick={() => setCor(c)} style={{ background: CORES[c].hex }} />)}</div></div>
          </div>
        </div>
        <div className="grupo"><h3>Lente</h3>
          <div className="cartoes" role="radiogroup" aria-label="Lente">
            {ORDEM_LENTES.map((l) => (
              <button key={l} className="cartao" role="radio" aria-checked={l === lente} onClick={() => setLente(l)}>
                <strong>{LENTES[l].nome}</strong><small>{LENTES[l].curto}</small><i style={{ background: LENTES[l].fundo }} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="fecho">
        <p><strong>{valor === null ? "Preço indisponível agora" : reais(valor)}</strong><span>{m.nome}, lente {LENTES[lente].nome.toLowerCase()}. O grau é combinado no pedido.</span></p>
        <button className="botao cheio" disabled={valor === null} onClick={() => por({ modelo: slug, cor, lente, quantidade: 1 })}>Pôr no carrinho</button>
        <button className="risco" onClick={() => provar(slug)}>Provar antes</button>
      </div>
    </div>
  );
}
