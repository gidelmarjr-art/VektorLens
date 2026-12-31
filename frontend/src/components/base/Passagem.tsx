import { ViewTransition, type ReactNode } from "react";

/** Troca de página: a antiga se apaga, a nova sobe. O cabeçalho e o menu ficam no lugar (ver "passagens" no CSS). */
export const Passagem = ({ children }: { children: ReactNode }) => <ViewTransition enter="pagina" exit="pagina" default="none">{children}</ViewTransition>;
