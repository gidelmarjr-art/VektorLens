import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";
import { precos } from "@backend/servicos/precos";
import { COMECA_NO_TOPO } from "@/lib/abertura/visita";
import { Loja } from "@/components/compra/Loja";
import { Rolagem } from "@/components/base/Rolagem";
import { Topo } from "@/components/estrutura/Topo";
import { Carrinho } from "@/components/compra/Carrinho";
import { Agendar } from "@/components/agenda/Agendar";
import { Receita } from "@/components/compra/Receita";

const display = Funnel_Display({ subsets: ["latin"], weight: ["300", "400"], variable: "--display" });
const texto = Funnel_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--texto" });

export const metadata: Metadata = {
  title: { default: "VektorLens, óculos inteligentes", template: "%s | VektorLens" },
  description: "Quinze armações desenhadas para tocar, responder e traduzir sem tirar seus olhos do mundo. Monte a sua, com ou sem grau.",
};
export const viewport: Viewport = { themeColor: "#16302f", width: "device-width", initialScale: 1 };

export default async function Raiz({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined; // renderização por requisição: o nonce da CSP muda a cada resposta
  return (
    <html lang="pt-BR" className={`${display.variable} ${texto.variable}`} suppressHydrationWarning>
      <body>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: COMECA_NO_TOPO }} />
        <a className="pular" href="#conteudo">Pular para o conteúdo</a>
        <Loja precos={await precos()}>
          <Rolagem />
          <Topo />
          {children}
          <Carrinho /><Agendar /><Receita />
        </Loja>
      </body>
    </html>
  );
}
