"use client";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { entra, preso, semMovimento } from "@/components/base/Rolagem";
import { Palavras, Revela } from "@/components/base/Revela";
import { Cruz, Silhueta } from "@/components/base/Marca";
import { LENTES, modeloDe, ORDEM_LENTES } from "@/lib/catalogo/catalogo";

const s = (x: string) => modeloDe(x)!.silhueta;

export function Passos() {
  const r = useRef<HTMLElement>(null), trilho = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const t = trilho.current!;
      gsap.to(t, { x: () => -(t.scrollWidth - innerWidth + 20), ease: "none", scrollTrigger: { trigger: r.current, start: "top top", end: "bottom bottom", scrub: preso(), invalidateOnRefresh: true } });
    });
    if (semMovimento()) return;
    gsap.utils.toArray<HTMLElement>(".passo").forEach((el, i) => entra(gsap.timeline({ scrollTrigger: { trigger: r.current, start: "top 60%" } }),
      el.querySelectorAll("[data-e]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, ease: "power3.out", stagger: .09 }, i * .12));
  }, { scope: r });
  return (
    <section className="passos-sec" ref={r}>
      <div className="passos-fixo">
        <Revela como="header" className="titulo"><h2><Palavras t="Do clique ao rosto" /></h2><p className="sobe">Cinco etapas entre escolher a armação e sair com ela ajustada.</p></Revela>
        <ol className="trilho" ref={trilho}>
          <li className="passo"><div className="cena-ui claro">
            <div className="ui-pilha">{["orbita", "eixo", "prisma"].map((x, i) => <span data-e key={x} className={i === 1 ? "sim" : ""}><Silhueta d={s(x)} />{modeloDe(x)!.nome}</span>)}</div>
          </div><h3>Escolha a armação</h3><p>Gire em 3D, troque a cor e compare os quinze desenhos.</p></li>
          <li className="passo"><div className="cena-ui petroleo">
            <div className="ui-lentes">{ORDEM_LENTES.map((l) => <span data-e key={l} style={{ background: LENTES[l].fundo }} />)}</div>
          </div><h3>Defina a lente</h3><p>Cinco tipos. O preço acompanha a escolha na mesma hora.</p></li>
          <li className="passo"><div className="cena-ui claro">
            <div className="ui-horas">{["9:00", "9:30", "10:00", "10:30", "11:00", "11:30", "13:00", "13:30", "14:00"].map((h, i) => <span data-e key={h} className={i === 4 ? "sim" : i === 1 || i === 6 ? "nao" : ""}>{h}</span>)}</div>
          </div><h3>Marque a prova</h3><p>Veja só horários livres. Reservou, ninguém mais pega.</p></li>
          <li className="passo"><div className="cena-ui nevoa">
            <div className="ui-medida"><Silhueta d={s("eixo")} /><i data-e className="m1"><Cruz /></i><i data-e className="m2"><Cruz /></i><small data-e>63 mm</small></div>
          </div><h3>Calibre no rosto</h3><p>O especialista mede pupilas e altura com a armação em você.</p></li>
          <li className="passo"><div className="cena-ui tinta">
            <div className="ui-prot"><strong data-e>P-7K2QF-M9XRA</strong>{["Recebido", "Em produção", "Enviado"].map((x, i) => <span data-e key={x} className={i < 2 ? "sim" : ""}>{x}</span>)}</div>
          </div><h3>Acompanhe pelo protocolo</h3><p>Um código mostra em que pé está, sem conta nem senha.</p></li>
        </ol>
      </div>
    </section>
  );
}
