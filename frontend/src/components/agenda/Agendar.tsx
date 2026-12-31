"use client";
import { Ligacao } from "@/components/base/Ligacao";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { MODELOS, reais, type Slug } from "@/lib/catalogo/catalogo";
import { Silhueta } from "@/components/base/Marca";
import { useLoja } from "@/components/compra/Loja";
import { Gaveta } from "@/components/base/Gaveta";

type Esp = { id: number; nome: string; especialidade: string };
type Ser = { id: number; nome: string; descricao: string; duracao_min: number; preco_centavos: number };
type Hor = { inicio: string; livre: boolean };
const FUSO = "America/Sao_Paulo";
const hora = (i: string) => new Date(i).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO });
export const quando = (i: string) => new Date(i).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: FUSO }) + ", às " + hora(i);

/** Próximos dias úteis de atendimento (domingo fechado), em AAAA-MM-DD no fuso da loja. */
function proximosDias(n = 12) {
  const f = new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO });
  const out: string[] = [];
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: FUSO }));
  for (let k = h >= 17 ? 1 : 0; out.length < n; k++) { // no fim do expediente, começa pelo dia seguinte
    const d = f.format(Date.now() + k * 864e5);
    if (new Date(d + "T12:00:00Z").getUTCDay() !== 0) out.push(d);
  }
  return out;
}

export function Agendar() {
  const { painel, abrir, modeloProva } = useLoja();
  return (
    <Gaveta nome="agendar" aberta={painel === "agendar"} fechar={() => abrir(null)} titulo="Agendar prova">
      <Formulario inicial={modeloProva} />
    </Gaveta>
  );
}

function Formulario({ inicial }: { inicial: Slug | null }) {
  const [base, setBase] = useState<{ especialistas: Esp[]; servicos: Ser[] } | null>(null);
  const [falha, setFalha] = useState("");
  const [servico, setServico] = useState(0);
  const [esp, setEsp] = useState(0);
  const dias = useMemo(() => proximosDias(), []);
  const [dia, setDia] = useState(dias[0]);
  const [grade, setGrade] = useState<Hor[] | null>(null);
  const [inicio, setInicio] = useState("");
  const [modelo, setModelo] = useState<Slug | "">(inicial ?? "");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<{ protocolo: string; inicio_em: string } | null>(null);
  const [volta, setVolta] = useState(0);
  const aviso = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    fetch("/api/especialistas").then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { setBase(d); setServico(d.servicos[0]?.id ?? 0); setEsp(d.especialistas[0]?.id ?? 0); })
      .catch(() => setFalha("Não conseguimos carregar a agenda. Feche e tente de novo."));
  }, []);
  useEffect(() => {
    if (!servico || !esp) return;
    const c = new AbortController();
    setGrade(null); setInicio("");
    fetch(`/api/especialistas/${esp}/horarios?data=${dia}&servico_id=${servico}`, { signal: c.signal })
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json()).erro)))).then((d) => setGrade(d.horarios))
      .catch((e) => { if (e.name !== "AbortError") { setGrade([]); setErro(e.message); } });
    return () => c.abort();
  }, [servico, esp, dia, volta]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!inicio) { setErro("Escolha um horário."); aviso.current?.scrollIntoView({ block: "center" }); return; }
    setEnviando(true); setErro("");
    try {
      const r = await fetch("/api/agendamentos", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ especialista_id: esp, servico_id: servico, modelo: modelo || null, cliente_nome: f.get("nome"), cliente_contato: f.get("contato"), inicio_em: inicio }),
      });
      const d = await r.json();
      if (r.ok) return setFeito(d);
      setErro(d.erro);
      if (r.status === 409) setVolta((v) => v + 1);
    } catch { setErro("Sem conexão. Verifique a internet e tente de novo."); }
    finally { setEnviando(false); }
  }

  if (feito) return (
    <div className="feito" role="status">
      <p>Horário reservado para {quando(feito.inicio_em)}.</p>
      <p className="protocolo">{feito.protocolo}</p>
      <p>Guarde esse protocolo. Com ele você acompanha a confirmação, sem precisar de conta.</p>
      <Ligacao className="botao cheio" href={`/protocolo?c=${feito.protocolo}`}>Acompanhar</Ligacao>
    </div>
  );
  if (falha) return <p className="erro">{falha}</p>;
  if (!base) return <p className="carregando">Carregando a agenda</p>;

  const manha = grade?.filter((g) => Number(hora(g.inicio).slice(0, 2)) < 12) ?? [], tarde = grade?.filter((g) => Number(hora(g.inicio).slice(0, 2)) >= 12) ?? [];
  return (
    <form className="form" onSubmit={enviar} noValidate={false}>
      <fieldset><legend>Serviço</legend>
        <div className="opcoes">{base.servicos.map((s) => (
          <label key={s.id}><input type="radio" name="servico" checked={servico === s.id} onChange={() => setServico(s.id)} />
            <span><strong>{s.nome}</strong><small>{s.descricao}</small><em>{s.duracao_min} min · {s.preco_centavos ? reais(s.preco_centavos) : "Sem custo"}</em></span></label>))}</div>
      </fieldset>
      <fieldset><legend>Especialista</legend>
        <div className="opcoes">{base.especialistas.map((s) => (
          <label key={s.id}><input type="radio" name="especialista" checked={esp === s.id} onChange={() => setEsp(s.id)} /><span><strong>{s.nome}</strong><small>{s.especialidade}</small></span></label>))}</div>
      </fieldset>
      <fieldset><legend>Dia</legend>
        <div className="dias">{dias.map((d) => {
          const t = new Date(d + "T12:00:00Z"), o = { timeZone: "UTC" } as const;
          return <label key={d}><input type="radio" name="dia" checked={dia === d} onChange={() => setDia(d)} /><span><small>{t.toLocaleDateString("pt-BR", { weekday: "short", ...o }).replace(".", "")}</small><strong>{t.getUTCDate()}</strong><small>{t.toLocaleDateString("pt-BR", { month: "short", ...o }).replace(".", "")}</small></span></label>;
        })}</div>
      </fieldset>
      <fieldset aria-busy={!grade}><legend>Horário</legend>
        {!grade ? <p className="carregando">Buscando horários</p> : !grade.some((g) => g.livre) ? <p className="nota">Sem horários livres nesse dia. Tente outro dia ou especialista.</p> :
          [["Manhã", manha], ["Tarde", tarde]].map(([t, l]) => (l as Hor[]).some((g) => g.livre) && (
            <div key={t as string} className="turno"><small>{t as string}</small><div className="horas">{(l as Hor[]).map((g) => (
              <label key={g.inicio}><input type="radio" name="hora" disabled={!g.livre} checked={inicio === g.inicio} onChange={() => { setInicio(g.inicio); setErro(""); }} /><span>{hora(g.inicio)}</span></label>))}</div></div>))}
      </fieldset>
      <fieldset><legend>Modelo que você quer provar <small>opcional</small></legend>
        <div className="prova">{MODELOS.map((m) => (
          <label key={m.slug}><input type="radio" name="modelo" checked={modelo === m.slug} onChange={() => setModelo(m.slug)} onClick={() => modelo === m.slug && setModelo("")} /><span><Silhueta d={m.silhueta} />{m.nome}</span></label>))}</div>
      </fieldset>
      <label className="campo"><span>Nome</span><input name="nome" required minLength={2} maxLength={80} autoComplete="name" /></label>
      <label className="campo"><span>E-mail ou telefone com DDD</span><input name="contato" required minLength={5} maxLength={120} autoComplete="email" /></label>
      <p ref={aviso} className="erro" role="alert">{erro}</p>
      <button className="botao cheio" disabled={enviando}>{enviando ? "Reservando" : inicio ? `Reservar ${hora(inicio)}` : "Reservar horário"}</button>
    </form>
  );
}
