import type { Metadata } from "next";
import { Passagem } from "@/components/base/Passagem";
import { Consulta } from "@/components/agenda/Consulta";
export const metadata: Metadata = { title: "Consultar protocolo", robots: { index: false }, referrer: "no-referrer" };
export default async function Pagina({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  const c = (await searchParams).c;
  return <Passagem><main id="conteudo" className="pagina estreita"><Consulta key={String(c)} inicial={typeof c === "string" ? c.slice(0, 20) : ""} /></main></Passagem>;
}
