import type { Metadata } from "next";
import { Passagem } from "@/components/base/Passagem";
import { Rodape } from "@/components/estrutura/Rodape";
export const metadata: Metadata = { title: "Privacidade" };
export default function Pagina() {
  return (
    <Passagem>
      <main id="conteudo" className="pagina estreita prosa">
        <h1>O que guardamos</h1>
        <p>Pedimos só o necessário para montar, provar e entregar seus óculos.</p>
        <h2>No pedido e no agendamento</h2>
        <p>Nome, um contato e, no pedido, a cidade. Servem para conferir a receita, combinar o pagamento e confirmar o horário. A equipe vê esses dados num painel fechado por senha.</p>
        <h2>No protocolo</h2>
        <p>Quem tem o código vê o andamento, os itens e o horário. Nome e contato não aparecem ali.</p>
        <h2>No seu navegador</h2>
        <p>O carrinho fica salvo no seu aparelho até você esvaziar. Não usamos cookies de anúncio nem de medição de audiência.</p>
        <h2>Para proteger o site</h2>
        <p>Registramos tentativas de reserva, de pedido e de acesso ao painel com um código derivado do endereço de rede, sem guardar o endereço em si.</p>
        <h2>Corrigir ou apagar</h2>
        <p>Informe seu protocolo à equipe para corrigir ou apagar seus dados.</p>
      </main>
      <Rodape />
    </Passagem>
  );
}
