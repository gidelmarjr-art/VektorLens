# O site

A parte que o visitante vê: páginas, animações, carrinho, agendamento e o painel da equipe. Foi feito com Next.js e React. As regras do negócio ficam na [API](../backend/README.md), e a apresentação do projeto está no [arquivo principal](../README.md).

## Rotas

| Rota | O que mostra |
| --- | --- |
| `/` | Abertura, um dia com os óculos, configurador, vitrine, medidas, recursos e etapas da compra |
| `/colecao` | As quinze armações, em versão de grau ou solar |
| `/modelo/[slug]` | Uma armação: 3D, cores, lentes, preço, desenho técnico, fotos e outros três modelos |
| `/pedido` | Fechamento do pedido e confirmação com o protocolo |
| `/protocolo` | Consulta do andamento de um pedido ou agendamento |
| `/privacidade` | O que a loja guarda e por quê |
| `/painel` | Agenda, pedidos e registro de atividade, só para a equipe |
| `/painel/entrar` | Entrada da equipe |

O carrinho, o agendamento e a explicação sobre o grau não têm rota própria. Eles abrem em uma gaveta lateral, sobre qualquer página.

## Onde fica cada coisa

| Caminho | O que tem |
| --- | --- |
| [`src/app`](src/app) | As páginas, os estilos, a tela de erro e a de página não encontrada. A pasta `api` só liga cada endereço à sua rota no backend |
| [`src/components/inicio`](src/components/inicio) | Um arquivo por seção da página inicial |
| [`src/components/modelo`](src/components/modelo) | Configurador, vitrine e desenho técnico |
| [`src/components/compra`](src/components/compra) | Carrinho, pedido e explicação sobre o grau |
| [`src/components/agenda`](src/components/agenda) | Agendamento e consulta de protocolo |
| [`src/components/painel`](src/components/painel) | Entrada da equipe e botões que mudam a situação |
| [`src/components/estrutura`](src/components/estrutura) | Topo, menu e rodapé |
| [`src/components/base`](src/components/base) | Peças usadas em todo o site: gaveta, link, foto, títulos animados e rolagem |
| [`src/lib/catalogo`](src/lib/catalogo) | Textos, cores, medidas e silhuetas dos modelos |
| [`src/lib/visor3d`](src/lib/visor3d) | A cena 3D do configurador |
| [`src/lib/abertura`](src/lib/abertura) | O tocador do filme da abertura |
| [`src/proxy.ts`](src/proxy.ts) | Defesas aplicadas a cada resposta |
| [`public`](public) | Fotos, modelos 3D e filmes prontos |

## Como as animações funcionam

- **Abertura:** é um vídeo comum com um truque. A metade de cima traz as cores e a de baixo, a transparência. O site junta as duas a cada quadro, e os óculos flutuam sobre a página. O último quadro do vídeo é igual à primeira imagem da página, por isso a troca não aparece.
- **Quando a abertura toca:** sempre que alguém entra no site, uma vez por visita. Quem chega por outra página vê a abertura na primeira ida ao início. Recarregar a página volta ao topo, direto na imagem principal. O botão, a rolagem e o teclado pulam a abertura.
- **Quando o filme não pode tocar:** sem placa de vídeo, o processador monta a transparência com um filme menor. Se o filme demorar demais, se a conexão for muito lenta ou se o aparelho recusar, entra uma versão curta com as letras da marca.
- **Óculos que seguem o cursor:** são 33 fotos da mesma armação em ângulos diferentes. A posição do cursor escolhe qual aparece.
- **Configurador:** a cena 3D roda separada da página, para um cálculo pesado não travar a rolagem. Se o aparelho não tiver suporte ou o modelo não carregar, entra a foto daquela cor.
- **Rolagem:** várias seções da página inicial avançam junto com a rolagem. Quem para no meio vê a animação parar também.
- **Troca de página:** a página antiga se apaga enquanto a nova sobe. O link começa a buscar o destino quando o cursor chega perto.
- **Menos movimento:** quem ativa essa opção no sistema recebe o site parado, com todo o conteúdo visível.

## O que fica guardado no navegador

- **Carrinho:** modelo, cor, lente e quantidade. Fica no aparelho até a pessoa esvaziar ou enviar o pedido. Preço não é guardado: ele vem sempre do banco.
- **Sessão da equipe:** um cookie que existe só para quem entra no painel. Dura oito horas e não pode ser lido pelo código da página.

Não há cookies de anúncio nem de medição de audiência.

## De onde vêm as fotos

Nenhuma foto é de banco de imagens. As armações foram desenhadas em código, em milímetros, na pasta [`estudio`](../estudio). O mesmo desenho gera tudo:

- 75 fotos de produto, cinco por armação: uma de frente em cada cor, uma de perfil e uma com lente solar;
- as cenas da página inicial, com livros, areia, blocos e vidro;
- os 33 ângulos dos óculos da página inicial e os três filmes da abertura: tela larga, celular e uma versão leve para navegadores sem placa de vídeo;
- os quinze modelos 3D do configurador;
- as silhuetas e as medidas do desenho técnico.

Por isso a armação que gira no configurador tem a mesma forma da que aparece nas fotos. As letras são Funnel Display e Funnel Sans, do Google Fonts.
