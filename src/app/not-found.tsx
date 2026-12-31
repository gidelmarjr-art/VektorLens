import { Ligacao } from "@/components/Ligacao";
import { Passagem } from "@/components/Passagem";
export default function NaoAchou() {
  return <Passagem><main id="conteudo" className="pagina estreita fora"><h1>Fora de foco</h1><p>Essa página não existe ou mudou de lugar.</p><Ligacao className="botao cheio" href="/colecao">Ver a coleção</Ligacao></main></Passagem>;
}
