"use client";
import Link from "next/link";
import { getImageProps } from "next/image";
import { useState, type ComponentProps } from "react";
import { foto, modeloDe } from "@/lib/catalogo/catalogo";
import { CAPA } from "@/lib/catalogo/capa";

export const TAMANHO_PALCO = "(max-width:900px) 100vw, 66vw";
const vistas = new Set<string>();
/** Traz a foto do palco antes do clique: a troca de página espera por ela para não abrir com um buraco. */
function adianta(href: string) {
  const m = modeloDe(href.match(/^\/modelo\/([a-z]+)/)?.[1] ?? "");
  if (!m || vistas.has(m.slug)) return; vistas.add(m.slug);
  const { props } = getImageProps({ src: foto(m.slug, CAPA[m.slug], "frente"), alt: "", fill: true, sizes: TAMANHO_PALCO });
  const i = new Image(); i.sizes = props.sizes ?? ""; i.srcset = props.srcSet ?? ""; i.src = props.src;
}

/** Link que busca a página inteira ao primeiro sinal de intenção (mouse em cima, foco ou toque), para a troca começar sem espera. */
export function Ligacao({ href, ...p }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const [perto, set] = useState(false);
  const chega = () => { if (!perto) { set(true); adianta(href); } };
  return <Link href={href} prefetch={perto ? true : null} onPointerEnter={chega} onFocus={chega} onTouchStart={chega} {...p} />;
}
