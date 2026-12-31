import type { Metadata } from "next";
import { Passagem } from "@/components/Passagem";
import { Pedido } from "@/components/Pedido";
export const metadata: Metadata = { title: "Fechar pedido", robots: { index: false } };
export default function Pagina() { return <Passagem><main id="conteudo" className="pagina estreita"><Pedido /></main></Passagem>; }
