# VektorLens

Loja de óculos inteligentes, do primeiro olhar até a entrega. A pessoa gira a armação em 3D, escolhe a cor e a lente, fecha o pedido ou marca uma prova, e acompanha tudo por um código, sem criar conta. Do outro lado, a equipe cuida da agenda e dos pedidos em um painel próprio. **As quinze armações, as fotos, o filme de abertura e os modelos 3D foram feitos em código para este projeto, e o banco de dados impede que duas pessoas reservem o mesmo horário.**

![Página de abertura do site: o nome VektorLens em letras grandes e, logo abaixo, os óculos Eixo em acetato preto sobre fundo verde-petróleo](docs/fotos/abertura.webp)

**Veja no ar:** [vektor-lens.vercel.app](https://vektor-lens.vercel.app). É um projeto de portfólio: preços, serviços, especialistas e as falas sobre som, voz e tradução são de exemplo. Nenhum pagamento é cobrado, e os clientes que aparecem nas fotos foram inventados.

**Neste arquivo:** [O que o site faz](#o-que-o-site-faz) · [As páginas](#as-páginas) · [Como um pedido anda](#como-um-pedido-anda) · [Como o projeto é organizado](#como-o-projeto-é-organizado) · [Como funciona por dentro](#como-funciona-por-dentro) · [Uso do código](#uso-do-código)

## O que o site faz

- **Abertura em 3D:** os óculos se montam peça por peça na tela, com placa, bateria e parafusos. Quando a última haste encaixa, a página se abre atrás deles.
- **Configurador:** são quinze armações, três cores para cada uma e cinco tipos de lente. O modelo gira com o mouse ou com o dedo, e o preço muda na hora.
- **Carrinho e pedido:** o carrinho continua lá quando a pessoa volta. O pedido aceita óculos com ou sem grau, e nada é cobrado no envio.
- **Prova com hora marcada:** a pessoa escolhe o serviço, o especialista, o dia e um horário livre. Dá para dizer qual armação quer provar.
- **Protocolo:** cada pedido e cada reserva gera um código. Com ele, qualquer pessoa vê o andamento sem senha e sem expor nome ou contato.
- **Painel da equipe:** a loja confirma horários, avança pedidos e consulta um registro do que aconteceu no site.

![Animação: as peças dos óculos se encaixam, a página inicial se abre, a armação acompanha o cursor e, na página do Vértice, a cor e a lente são trocadas](docs/fotos/animacao-principal.webp)

## As páginas

### Início: `/`

A abertura mostra os óculos por dentro antes de mostrar o site, e pode ser pulada a qualquer momento. Ela toca uma vez por visita: quem recarrega a página volta direto para o início.

![Cena da abertura: a haste aberta mostra a placa, a bateria e o alto-falante, com a tampa e os parafusos chegando](docs/fotos/montagem.webp)

| Um dia com os óculos | Configurador na página inicial |
| --- | --- |
| ![Óculos âmbar sobre dois livros, com a luz da janela e a pergunta "O que eu tenho hoje?" às 07:10](docs/fotos/um-dia.webp) | ![Eixo em tartaruga com lente degradê, seguido das opções de modelo, cor e lente e do preço](docs/fotos/configurador-inicio.webp) |
| **Mapa de medidas que segue o cursor** | **As cinco lentes** |
| ![Desenho do Eixo cercado por traços que apontam para o cursor, com a medida de 70 mm entre os centros](docs/fotos/mapa-de-medidas.webp) | ![Lista de recursos ao lado de uma foto com cinco lentes em fila, da transparente à escura](docs/fotos/lentes.webp) |

### Coleção: `/colecao`

As quinze armações em grade, com preço, medidas e troca de cor sem sair da página.

![Grade da coleção com as armações Eixo, Órbita e Prisma, cada uma com nome, medidas, preço e três cores](docs/fotos/colecao.webp)

| A mesma coleção com lente solar | Menu com as quinze silhuetas |
| --- | --- |
| ![Grade da coleção na opção Solares, com lentes escuras e preços atualizados](docs/fotos/colecao-solares.webp) | ![Menu aberto com fotos das armações de grau e solares e a lista dos quinze modelos com suas silhuetas](docs/fotos/menu.webp) |

### Modelo: `/modelo/[slug]`

Cada armação tem sua página, como `/modelo/vertice`, com o 3D no lugar da foto principal e um desenho técnico em escala.

![Página do Vértice em petróleo translúcido, com as opções de cor, as cinco lentes e o preço de R$ 1.940](docs/fotos/modelo.webp)

| Lente que escurece com o sol | Desenho técnico e fotos |
| --- | --- |
| ![Zênite dourado com lente fotossensível e um controle que vai de "Dentro de casa" a "No sol"](docs/fotos/modelo-fotossensivel.webp) | ![Desenho do Vértice com as medidas em milímetros e, abaixo, duas fotos do modelo](docs/fotos/modelo-desenho-tecnico.webp) |

### Agendar prova: abre em qualquer página

O formulário entra pela lateral e só deixa escolher horário livre. Se alguém reservar primeiro, a grade se atualiza e a pessoa escolhe outro.

![Gaveta de agendamento com três especialistas, os próximos doze dias e os horários da manhã e da tarde, com os ocupados riscados](docs/fotos/agendar.webp)

| Reserva feita | Horário que outra pessoa pegou antes |
| --- | --- |
| ![Aviso de horário reservado para terça-feira, 5 de janeiro, às 14:00, com o código do protocolo](docs/fotos/agendar-reservado.webp) | ![Aviso em vermelho: "Esse horário acabou de ser reservado. Escolha outro.", com o horário das 10:00 já riscado](docs/fotos/agendar-horario-ocupado.webp) |

### Pedido: `/pedido`

O resumo do carrinho fica ao lado do formulário, e o botão mostra o valor antes do envio.

![Página de pedido com a escolha do grau, nome, contato e cidade preenchidos, e dois itens no carrinho somando R$ 6.680](docs/fotos/pedido.webp)

| Carrinho | Pedido recebido |
| --- | --- |
| ![Gaveta do carrinho com duas armações, quantidade, opção de remover e o total](docs/fotos/carrinho.webp) | ![Confirmação do pedido com o código do protocolo e o aviso de que nada foi cobrado](docs/fotos/pedido-recebido.webp) |

### Protocolo: `/protocolo`

A mesma busca serve para pedido e agendamento, e nunca mostra nome nem contato.

![Consulta de um pedido em produção, com as quatro etapas, os itens e o total](docs/fotos/protocolo-pedido.webp)

| Andamento de um agendamento | Pedido cancelado |
| --- | --- |
| ![Consulta de um agendamento confirmado, com data, serviço, especialista e modelo para provar](docs/fotos/protocolo-agendamento.webp) | ![Consulta que mostra a frase "Este pedido foi cancelado." com os itens e o total](docs/fotos/protocolo-cancelado.webp) |

### Painel da equipe: `/painel`

Área fechada por senha. Cada linha mostra só os botões que fazem sentido para a situação daquele cliente.

![Agenda do dia no painel, com nove clientes, serviço, especialista, situação e botões para confirmar, concluir ou cancelar](docs/fotos/painel-agenda.webp)

| Pedidos | Registro de atividade |
| --- | --- |
| ![Lista dos últimos pedidos com cliente, itens, total, situação e o botão da próxima etapa](docs/fotos/painel-pedidos.webp) | ![Registro com entradas no painel, pedidos criados, horário disputado e senha errada, cada um com hora e código de origem](docs/fotos/painel-registro.webp) |

| Tela | O que dá para fazer |
| --- | --- |
| Entrada | Entrar com a senha da equipe. Depois de seis tentativas em quinze minutos, é preciso esperar. |
| Agenda | Ver o dia, mudar de data, confirmar, concluir ou cancelar um horário. |
| Pedidos | Ver os cem pedidos mais recentes, iniciar a produção, marcar envio e entrega ou cancelar. |
| Registro | Conferir as cem últimas ações do site, como reservas, pedidos, senhas erradas e tentativas barradas. |

### Privacidade: `/privacidade`

Diz em poucas linhas o que a loja guarda e por quê. Quem cai em um endereço errado encontra uma página com o caminho de volta.

| Privacidade | Página não encontrada |
| --- | --- |
| ![Página "O que guardamos", com explicações sobre pedido, protocolo, navegador e proteção do site](docs/fotos/privacidade.webp) | ![Página "Fora de foco", com o aviso de que o endereço não existe e um botão para a coleção](docs/fotos/pagina-nao-encontrada.webp) |

### No celular

As telas se reorganizam para caber na mão, e a abertura tem um filme vertical só para o celular.

![Quatro telas de celular lado a lado: abertura, página do Vértice, escolha de dia e horário e consulta de protocolo](docs/fotos/celular.webp)

## Como um pedido anda

O cliente envia o pedido e recebe um código. A equipe avança uma etapa por vez no painel, e a consulta do protocolo passa a mostrar a nova situação.

![Animação com duas telas: à esquerda, a equipe inicia a produção, marca o envio e a entrega; à direita, o cliente consulta o protocolo e vê cada etapa mudar](docs/fotos/fluxo-do-pedido.webp)

| Situação do pedido | O que o cliente vê | Próximo passo |
| --- | --- | --- |
| Recebido | Etapa "Recebido" marcada | A equipe inicia a produção ou cancela |
| Em produção | Etapa "Em produção" marcada | A equipe marca como enviado ou cancela |
| Enviado | Etapa "Enviado" marcada | A equipe marca como entregue. Já não dá para cancelar |
| Entregue | As quatro etapas concluídas | Nenhum, o pedido terminou |
| Cancelado | "Este pedido foi cancelado." | Nenhum, o pedido terminou |

O agendamento segue a mesma ideia, com menos etapas:

| Situação do agendamento | O que o cliente vê | Próximo passo |
| --- | --- | --- |
| Pendente | "Reservado", com data, serviço e especialista | A equipe confirma ou cancela |
| Confirmado | "Confirmado" | A equipe conclui depois do atendimento ou cancela |
| Concluído | "Atendido" | Nenhum, o atendimento terminou |
| Cancelado | "Este agendamento foi cancelado." | O horário volta a ficar livre |

## Como o projeto é organizado

```text
VektorLens/
├── frontend/          o site
│   ├── src/app/           as páginas e os endereços da API
│   ├── src/components/    as partes de cada página
│   ├── src/lib/           catálogo, cena 3D e filme da abertura
│   └── public/            fotos, modelos 3D e filmes prontos
├── backend/           as regras do negócio e os dados
│   ├── rotas/             o que cada endereço da API faz
│   ├── servicos/          agenda, preços, catálogo e painel
│   ├── seguranca/         validação, limites, sessão e registro
│   ├── banco/             tabelas, dados de exemplo e conexão
│   └── testes/            testes de ponta a ponta
├── estudio/           desenho das armações, fotos e filme, em Python
└── docs/fotos/        as imagens deste arquivo
```

Cada parte tem sua própria explicação: [o site](frontend/README.md) e [a API](backend/README.md).

| Tecnologia | Para que serve aqui |
| --- | --- |
| Next.js e React | Montam as páginas no servidor e cuidam da interação no navegador |
| TypeScript | Aponta erros de tipo antes de o código ir ao ar, no site e na API |
| PostgreSQL | Guarda catálogo, pedidos e agenda, e recusa horários que se cruzam |
| Three.js | Desenha os óculos em 3D no configurador |
| GSAP e Lenis | Coordenam as animações e suavizam a rolagem |
| Zod | Confere cada dado que chega à API |
| Blender com Python | Gera as armações, as fotos e o filme da abertura |

## Como funciona por dentro

- **Reserva dupla:** duas pessoas podem clicar no mesmo horário ao mesmo tempo. A API atende uma por vez para cada especialista e recalcula a grade antes de gravar. Se algo escapar, o próprio banco recusa horários que se cruzam. Um teste dispara vinte reservas simultâneas, e só uma entra.
- **Preço no servidor:** o navegador manda só o que foi escolhido, nunca valores. O total sai dos preços do banco, e um pedido que tente informar o próprio preço é recusado.
- **Pedido repetido:** clique duplo ou internet instável podem enviar o mesmo pedido duas vezes. Cada envio leva uma chave única, e a repetição devolve o pedido que já existe em vez de criar outro.
- **Dados conferidos na entrada:** campos a mais, tipos errados, textos enormes e datas impossíveis são barrados antes de chegar ao banco. A resposta diz qual campo corrigir.
- **Limite de tentativas:** reservas, pedidos, consultas e senhas têm um teto por período. A contagem fica no banco, então reiniciar o servidor não zera o limite. Falsificar o endereço de origem também não escapa dele.
- **Privacidade no protocolo e no registro:** o código pode ser compartilhado, por isso a consulta não devolve nome nem contato. O registro de atividade guarda um código derivado do endereço de rede, nunca o endereço em si.
- **Painel protegido:** a senha é guardada só como resumo criptográfico, e a sessão dura oito horas em um cookie assinado que o código da página não consegue ler. As etapas seguem uma ordem fixa: um horário pendente não pula direto para concluído.
- **Defesas no navegador:** cada resposta autoriza apenas os scripts do próprio site, com um código de uso único. Outros sites não conseguem enviar formulários para a API nem exibir a loja dentro de uma moldura.
- **Falhas previstas:** sem banco, o site abre e só a compra fica indisponível. Sem 3D, entra a foto. Em navegadores sem placa de vídeo, a abertura toca um filme mais leve. Se o filme não chegar a tempo, uma abertura curta com letras toma o lugar dele. As mensagens de erro são claras e não revelam detalhes internos.
- **Desempenho:** o 3D roda fora da linha principal da página, para não travar a rolagem. As fotos saem no tamanho de cada tela, e a próxima página começa a ser buscada quando o cursor chega perto do link.
- **Acessibilidade:** menu, gavetas, configurador e formulários funcionam pelo teclado, com foco visível e atalho para o conteúdo. As mudanças de estado são anunciadas a leitores de tela, e quem pede menos movimento no sistema recebe o site sem animações.
- **Testes de ponta a ponta:** 51 verificações sobem o site com um banco temporário, usam a API como um visitante usaria e apagam tudo no fim. Elas cobrem agenda, validação, limites, pedidos, protocolo, painel e registro.

## Uso do código

Este código está aqui só para ser visto, como portfólio. Todos os direitos são reservados. Ele não pode ser copiado, modificado nem publicado sem autorização do autor.
