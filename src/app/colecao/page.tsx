import type { Metadata } from "next";
import { Vitrine } from "@/components/Vitrine";
import { Rodape } from "@/components/Rodape";

export const metadata: Metadata = { title: "Coleção", description: "Dez armações VektorLens em acetato e metal, de grau ou solares." };

export default async function Colecao({ searchParams }: { searchParams: Promise<{ lente?: string | string[] }> }) {
  const solar = (await searchParams).lente === "solar";
  return (
    <>
      <main id="conteudo" className="pagina"><Vitrine key={String(solar)} nivel={1} titulo="Dez armações" inicial={solar ? "solar" : "grau"} /></main>
      <Rodape />
    </>
  );
}
