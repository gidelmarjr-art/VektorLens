-- Dados de exemplo: nomes e preços precisam ser trocados pelos reais.
INSERT INTO especialistas (nome, especialidade) VALUES
  ('Helena Prado',  'Lentes multifocais e adaptação'),
  ('Caio Bastos',   'Ajuste de armação e calibração'),
  ('Iara Monteiro', 'Medição e primeira receita');

INSERT INTO servicos (nome, descricao, duracao_min, preco_centavos) VALUES
  ('Prova de armação',      'Experimente até cinco modelos e saia com as medidas anotadas.', 30, 0),
  ('Calibração completa',   'Distância pupilar, altura de montagem e ajuste das hastes.',     60, 12000),
  ('Revisão e reajuste',    'Alinhamento, troca de plaquetas e limpeza.',                     30, 4000);

INSERT INTO modelos_oculos (slug, nome, categoria, preco_base_centavos, cores) VALUES
  ('eixo',      'Eixo',      'acetato',   189000, '{preto,tartaruga,petroleo}'),
  ('orbita',    'Órbita',    'acetato',   179000, '{tartaruga,fume,preto}'),
  ('prisma',    'Prisma',    'metal',     219000, '{ouro,aco,grafite}'),
  ('tangente',  'Tangente',  'acetato',   189000, '{vinho,preto,tartaruga}'),
  ('meridiano', 'Meridiano', 'acetato',   179000, '{ambar,tartaruga,preto}'),
  ('zenite',    'Zênite',    'metal',     229000, '{aco,ouro,grafite}'),
  ('azimute',   'Azimute',   'misto',     209000, '{preto,tartaruga,oliva}'),
  ('apice',     'Ápice',     'acetato',   199000, '{preto,oliva,vinho}'),
  ('nadir',     'Nadir',     'acetato',   169000, '{osso,preto,fume}'),
  ('foco',      'Foco',      'flutuante', 239000, '{aco,ouro,grafite}');

INSERT INTO lentes (slug, nome, acrescimo_centavos) VALUES
  ('transparente', 'Transparente',        0),
  ('azul',         'Filtro de luz azul',  18000),
  ('foto',         'Fotossensível',       42000),
  ('degrade',      'Degradê',             24000),
  ('solar',        'Solar',               24000);
