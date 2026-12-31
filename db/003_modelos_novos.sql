-- Cinco armações novas. Preços de exemplo, como em 002_seed.sql.
INSERT INTO modelos_oculos (slug, nome, categoria, preco_base_centavos, cores) VALUES
  ('vertice',   'Vértice',   'acetato', 194000, '{petroleo,tartaruga,preto}'),
  ('paralelo',  'Paralelo',  'metal',   234000, '{grafite,ouro,aco}'),
  ('radiano',   'Radiano',   'metal',   204000, '{ouro,aco,grafite}'),
  ('solsticio', 'Solstício', 'acetato', 209000, '{fume,vinho,preto}'),
  ('arco',      'Arco',      'acetato', 164000, '{oliva,osso,tartaruga}');
