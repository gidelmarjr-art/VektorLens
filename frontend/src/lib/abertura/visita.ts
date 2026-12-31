/**
 * Quem vê a montagem: todo mundo que entra no site, uma vez por visita.
 * Quem entra por outra página vê quando chega ao início pela primeira vez. Recarregar ou voltar leva direto à hero.
 */
const CHAVE = "vektorlens-abertura";
const chegada = () => (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type ?? "navigate";

export const recarregou = () => chegada() === "reload";
export function mereceAbertura(porDentro: boolean) {
  if (!porDentro) return !["reload", "back_forward"].includes(chegada());
  try { return !sessionStorage.getItem(CHAVE); } catch { return false; }
}
export const marcaAbertura = () => { try { sessionStorage.setItem(CHAVE, "1"); } catch {} };

/** Aba aberta em segundo plano ou adiantada pelo navegador: a abertura espera a pessoa chegar. */
export const quandoAparecer = () => new Promise<void>((ok) => {
  if (!document.hidden) return ok();
  const v = () => { if (!document.hidden) { document.removeEventListener("visibilitychange", v); ok(); } };
  document.addEventListener("visibilitychange", v);
});

/** Roda antes da primeira pintura (layout.tsx). O início cuida da própria posição de rolagem: recarregado, ele nasce no topo, na hero.
 *  Precisa valer desde a primeira visita, porque ao recarregar o navegador já decidiu antes de a página rodar. Quem volta por dentro do site é com Rolagem.tsx. */
export const COMECA_NO_TOPO = `if(location.pathname==="/"){history.scrollRestoration="manual";if(location.hash&&(performance.getEntriesByType("navigation")[0]||{}).type==="reload")history.replaceState(history.state,"","/"+location.search)}`;
