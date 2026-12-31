# A API

A parte que guarda os dados e aplica as regras da loja. Ela entrega o catálogo, mostra horários livres, recebe agendamentos e pedidos, responde às consultas de protocolo e atende o painel da equipe. As telas ficam no [site](../frontend/README.md), e a apresentação do projeto está no [arquivo principal](../README.md).

## O que ela faz

| Endereço | O que faz |
| --- | --- |
| `GET /api/modelos` | Lista armações, lentes e preços |
| `GET /api/especialistas` | Lista especialistas e serviços |
| `GET /api/especialistas/[id]/horarios` | Mostra a grade de um dia, com horários livres e ocupados |
| `POST /api/agendamentos` | Reserva um horário |
| `POST /api/pedidos` | Registra um pedido |
| `GET /api/protocolo/[codigo]` | Mostra o andamento, sem nome nem contato |
| `POST /api/painel/entrar` e `POST /api/painel/sair` | Abrem e fecham a sessão da equipe |
| `PATCH /api/agendamentos/[id]/status` | Muda a situação de um agendamento, só com sessão |
| `PATCH /api/pedidos/[id]/status` | Muda a situação de um pedido, só com sessão |

## Onde fica cada coisa

| Caminho | O que tem |
| --- | --- |
| [`rotas`](rotas) | Um arquivo por assunto: recebe, confere, grava e responde |
| [`servicos/agenda.ts`](servicos/agenda.ts) | A grade de horários, usada tanto para mostrar quanto para reservar |
| [`servicos/catalogo.ts`](servicos/catalogo.ts) e [`servicos/precos.ts`](servicos/precos.ts) | Armações, lentes e preços |
| [`servicos/painel.ts`](servicos/painel.ts) | As consultas que alimentam o painel |
| [`seguranca/esquemas.ts`](seguranca/esquemas.ts) | O formato aceito em cada envio e a ordem das etapas |
| [`seguranca/seguranca.ts`](seguranca/seguranca.ts) | Limites, sessão, registro de atividade e tratamento de erros |
| [`banco/migracoes`](banco/migracoes) | As tabelas e os dados de exemplo |
| [`banco/conexao.ts`](banco/conexao.ts) e [`banco/opcoes.ts`](banco/opcoes.ts) | A ligação com o PostgreSQL, cifrada e com o servidor conferido fora da máquina de desenvolvimento |
| [`testes/api.mjs`](testes/api.mjs) | Os testes de ponta a ponta |

## As regras do negócio

**Agenda**

- O atendimento vai de segunda a sábado, das 9h às 18h, com pausa das 12h às 13h.
- Os horários começam a cada trinta minutos. Um serviço de uma hora só aparece livre se couber inteiro.
- A reserva precisa de pelo menos trinta minutos de antecedência e vai até sessenta dias à frente.
- Um especialista atende uma pessoa por vez. A regra vale na API e também no banco, que recusa horários que se cruzam.
- Cancelar libera o horário na mesma hora.

**Pedido**

- Cada item traz armação, cor, lente e quantidade. A cor precisa existir naquela armação.
- São até dez itens por pedido e até cinco unidades de cada um.
- O total é a soma da armação com a lente, sempre com os preços do banco. Nada é cobrado no envio.
- O mesmo envio repetido devolve o pedido que já existe.

**Situações**

- Agendamento: pendente, confirmado e concluído. Pode ser cancelado antes de concluir.
- Pedido: recebido, em produção, enviado e entregue. Pode ser cancelado até a produção.
- Nenhuma etapa pode ser pulada, e uma situação final não muda mais.

**Limites por visitante**

| Ação | Limite |
| --- | --- |
| Reservar horário | 8 a cada 10 minutos, e 5 por contato em um dia |
| Enviar pedido | 8 a cada 10 minutos |
| Tentar a senha do painel | 6 a cada 15 minutos, com um teto geral de 60 |
| Consultar protocolo | 20 por minuto |
| Consultar horários | 120 por minuto |

**Registro de atividade**

- Ficam registrados pedidos, reservas, mudanças de situação, horários disputados, dados inválidos, senhas erradas e limites atingidos.
- O registro não guarda endereço de rede, nome nem contato. A origem aparece como um código que não revela o endereço.

## O que os testes cobrem

São 51 verificações de ponta a ponta. Elas criam um banco temporário, sobem o site, chamam a API de verdade e apagam o banco no fim.

| Grupo | Verificações | O que garante |
| --- | --- | --- |
| Catálogo e cabeçalhos | 4 | Quinze modelos com preço e as proteções presentes em cada resposta |
| Agenda | 10 | Grade correta, domingo fechado e só uma reserva aceita entre vinte simultâneas |
| Validação | 12 | Dados errados, grandes demais, de outra origem ou com código malicioso são recusados ou viram texto comum |
| Limite de tentativas | 2 | A nona tentativa é barrada, mesmo com o endereço falsificado |
| Pedido | 6 | Total calculado pelo banco e clique duplo gerando um pedido só |
| Protocolo | 2 | Andamento sem dados pessoais e código inexistente tratado |
| Painel | 12 | Entrada protegida, etapas na ordem e horário liberado ao cancelar |
| Registro | 2 | Ações registradas sem endereço de rede, nome ou contato |

Os especialistas, os serviços e os preços do banco são de exemplo.
