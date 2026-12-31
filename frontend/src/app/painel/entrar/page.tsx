import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { temSessao } from "@backend/seguranca/seguranca";
import { Entrar } from "@/components/painel/Entrar";
export const metadata: Metadata = { title: "Entrar no painel", robots: { index: false } };
export default async function Pagina() {
  if (await temSessao()) redirect("/painel");
  return <main id="conteudo" className="pagina estreita"><h1>Painel da equipe</h1><Entrar /></main>;
}
