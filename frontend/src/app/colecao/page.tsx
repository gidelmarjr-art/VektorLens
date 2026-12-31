import type { Metadata } from "next";
import { Vitrine } from "@/components/modelo/Vitrine";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export const metadata: Metadata = { title: "Coleção", description: "Quinze armações VektorLens em acetato e metal, de grau ou solares." };

export default async function Colecao({ searchParams }: { searchParams: Promise<{ lente?: string | string[] }> }) {
  const solar = (await searchParams).lente === "solar";
  return (
    <Passagem>
      <main id="conteudo" className="pagina"><Vitrine nivel={1} titulo="Quinze armações" inicial={solar ? "solar" : "grau"} /></main>
      <Rodape />
    </Passagem>
  );
}
