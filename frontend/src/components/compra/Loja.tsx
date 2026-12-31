"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lente, Slug } from "@/lib/catalogo/catalogo";

export type Item = { modelo: Slug; cor: string; lente: Lente; quantidade: number };
export type Painel = "menu" | "carrinho" | "agendar" | "receita" | null;
export type Precos = { modelos: Record<string, number>; lentes: Record<string, number> } | null;

type Ctx = {
  itens: Item[]; total: number | null; pronto: boolean;
  preco: (m: string, l: string) => number | null;
  por: (i: Item) => void; mudar: (i: number, q: number) => void; esvaziar: () => void;
  painel: Painel; abrir: (p: Painel) => void;
  modeloProva: Slug | null; provar: (m: Slug | null) => void;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useLoja = () => useContext(C);
const CHAVE = "vl:carrinho:1";

export function Loja({ precos, children }: { precos: Precos; children: ReactNode }) {
  const [itens, set] = useState<Item[]>([]);
  const [pronto, setPronto] = useState(false);
  const [painel, abrir] = useState<Painel>(null);
  const [modeloProva, setModelo] = useState<Slug | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Item[];
      set(v.filter((i) => precos?.modelos[i.modelo] !== undefined && precos.lentes[i.lente] !== undefined && i.quantidade > 0).slice(0, 10));
    } catch {}
    setPronto(true);
  }, [precos]);
  useEffect(() => { if (pronto) try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch {} }, [itens, pronto]);

  const preco = useCallback((m: string, l: string) => {
    const a = precos?.modelos[m], b = precos?.lentes[l];
    return a === undefined || b === undefined ? null : a + b;
  }, [precos]);

  const v = useMemo<Ctx>(() => ({
    itens, pronto, preco, painel, abrir, modeloProva,
    total: itens.reduce<number | null>((s, i) => { const p = preco(i.modelo, i.lente); return s === null || p === null ? null : s + p * i.quantidade; }, 0),
    por: (n) => {
      set((a) => {
        const k = a.findIndex((i) => i.modelo === n.modelo && i.cor === n.cor && i.lente === n.lente);
        if (k >= 0) return a.map((i, j) => (j === k ? { ...i, quantidade: Math.min(5, i.quantidade + n.quantidade) } : i));
        return [...a, n].slice(-10);
      });
      abrir("carrinho");
    },
    mudar: (k, q) => set((a) => (q < 1 ? a.filter((_, j) => j !== k) : a.map((i, j) => (j === k ? { ...i, quantidade: Math.min(5, q) } : i)))),
    esvaziar: () => set([]),
    provar: (m) => { setModelo(m); abrir("agendar"); },
  }), [itens, pronto, preco, painel, modeloProva]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
