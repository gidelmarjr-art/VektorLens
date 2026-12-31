"use client";
import Image from "next/image";
import { useEffect, useRef, useState, ViewTransition, type ReactNode } from "react";
import { abrirPalco, temPlaca, type Palco } from "@/lib/visor3d/palco3d";
import { CORES, foto, LENTES, modeloDe, MODELOS, ORDEM_LENTES, reais, type Lente, type Slug } from "@/lib/catalogo/catalogo";
import { CAPA, CORES_DE } from "@/lib/catalogo/capa";
import { Silhueta } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { TAMANHO_PALCO } from "@/components/base/Ligacao";
import { depoisDaAbertura, semMovimento } from "@/components/base/Rolagem";

/** Liga o palco à foto do cartão que trouxe a pessoa até aqui: na troca de página, uma cresce até virar o outro. */
const Compartilha = ({ nome, children }: { nome?: string; children: ReactNode }) => (nome ? <ViewTransition name={nome} share="morfa" default="none">{children}</ViewTransition> : children);

/** Configurador 3D: usado na página inicial (com troca de modelo) e na página do produto (modelo fixo). */
export function Montador({ fixo, palcoRef, children }: { fixo?: Slug; palcoRef?: (c: Palco | null) => void; children?: ReactNode }) {
  const { preco, por, provar } = useLoja();
  const lugar = useRef<HTMLDivElement>(null);
  const palco = useRef<Palco | null>(null);
  const [slug, setSlug] = useState<Slug>(fixo ?? "eixo");
  const [cor, setCor] = useState(CAPA[fixo ?? "eixo"]);
  const [lente, setLente] = useState<Lente>("transparente");
  const [sol, setSol] = useState(0);
  const [estado, setEstado] = useState<"espera" | "pronto" | "sem3d">("espera");
  const lado = useRef(0);
  const m = modeloDe(slug)!, k = MODELOS.findIndex((x) => x.slug === slug), valor = preco(slug, lente);
  const agora = useRef({ slug, cor, lente, sol }); agora.current = { slug, cor, lente, sol };

  useEffect(() => {
    let vivo = true, ligado = false;
    const liga = async () => {
      if (ligado || !vivo) return; ligado = true; io.disconnect();
      try {
        const c = await abrirPalco(lugar.current!, { livre: !!fixo, calmo: semMovimento() });
        if (!vivo) return c.destruir();
        palco.current = c; palcoRef?.(c);
        c.lente(agora.current.lente, agora.current.sol);
        await c.mostrar(agora.current.slug, agora.current.cor);
        if (vivo) setEstado("pronto");
      } catch (err) { console.warn("3D indisponível", err); if (vivo) setEstado("sem3d"); }
    };
    // perto da tela liga já; antes disso, adianta na primeira folga depois da abertura, para nada nascer no meio da rolagem
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) liga(); }, { rootMargin: "900px" });
    io.observe(lugar.current!);
    const economia = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!economia) depoisDaAbertura().then(() => { if (vivo) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300)))(() => { if (vivo && !ligado && temPlaca()) liga(); }, { timeout: 2500 }); });
    return () => { vivo = false; io.disconnect(); palco.current?.destruir(); palco.current = null; palcoRef?.(null); };
    // o palco nasce uma vez por montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { palco.current?.mostrar(slug, cor, lado.current).catch(() => setEstado("sem3d")); lado.current = 0; }, [slug, cor]);
  useEffect(() => { palco.current?.lente(lente, sol); }, [lente, sol]);

  const troca = (d: number) => { const n = MODELOS[(k + d + MODELOS.length) % MODELOS.length].slug; lado.current = d; setSlug(n); setCor(CAPA[n]); };
  return (
    <div className={`montador ${estado}`}>
      <Compartilha nome={fixo && `foto-${fixo}`}><div className="palco">
        {fixo && <span className="capa-3d"><Image src={foto(fixo, CAPA[fixo], "frente")} alt="" fill sizes={TAMANHO_PALCO} loading="eager" fetchPriority="high" /></span>}
        <div className="tela" ref={lugar} role="img" aria-label={`${m.nome} em ${CORES[cor].nome.toLowerCase()}, lente ${LENTES[lente].nome.toLowerCase()}. Arraste para girar.`} />
        {estado === "sem3d" && <Image src={foto(slug, cor, "frente")} alt={m.nome} fill sizes="100vw" />}
        <label className={`sol ${lente === "foto" ? "sim" : ""}`} inert={lente !== "foto"}><span>Dentro de casa</span><input type="range" min={0} max={100} value={sol * 100} aria-label="Intensidade do sol" onChange={(e) => setSol(+e.target.value / 100)} /><span>No sol</span></label>
      </div></Compartilha>
      {children}
      <div className="controles">
        <div className="grupo"><h3>Armação</h3>
          <div className="cartoes">
            {!fixo && (
              <div className="cartao estilo"><strong>Modelo</strong><small aria-live="polite" key={slug} className="vira">{m.nome}</small>
                <div><button aria-label="Modelo anterior" onClick={() => troca(-1)}>‹</button><Silhueta key={slug} className="vira" d={m.silhueta} /><button aria-label="Próximo modelo" onClick={() => troca(1)}>›</button></div></div>
            )}
            <div className="cartao" role="radiogroup" aria-label="Cor"><strong>Cor</strong><small key={cor} className="vira">{CORES[cor].nome}</small>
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
        <p><strong key={valor} className="vira">{valor === null ? "Preço indisponível agora" : reais(valor)}</strong><span>{m.nome}, lente {LENTES[lente].nome.toLowerCase()}. O grau é combinado no pedido.</span></p>
        <button className="botao cheio" disabled={valor === null} onClick={() => por({ modelo: slug, cor, lente, quantidade: 1 })}>Pôr no carrinho</button>
        <button className="risco" onClick={() => provar(slug)}>Provar antes</button>
      </div>
    </div>
  );
}
