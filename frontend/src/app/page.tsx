import { Hero } from "@/components/inicio/Hero";
import { Frase } from "@/components/inicio/Frase";
import { Dia } from "@/components/inicio/Dia";
import { Montar } from "@/components/inicio/Montar";
import { Vitrine } from "@/components/modelo/Vitrine";
import { Campo } from "@/components/inicio/Campo";
import { Faixa } from "@/components/inicio/Faixa";
import { Recursos } from "@/components/inicio/Recursos";
import { Passos } from "@/components/inicio/Passos";
import { Editorial } from "@/components/inicio/Editorial";
import { Detalhes } from "@/components/inicio/Detalhes";
import { Grau } from "@/components/inicio/Grau";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";

export default function Inicio() {
  return (
    <Passagem>
      <main id="conteudo">
        <Hero /><Frase /><Dia /><Montar />
        <Vitrine titulo="Quinze desenhos" />
        <Campo /><Faixa /><Recursos /><Passos /><Editorial /><Detalhes /><Grau />
      </main>
      <Rodape />
    </Passagem>
  );
}
