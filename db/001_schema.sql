CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE especialistas (
  id            smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome          text NOT NULL,
  especialidade text NOT NULL,
  ativo         boolean NOT NULL DEFAULT true
);

CREATE TABLE servicos (
  id             smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome           text NOT NULL,
  descricao      text NOT NULL,
  duracao_min    integer NOT NULL CHECK (duracao_min BETWEEN 10 AND 240),
  preco_centavos integer NOT NULL CHECK (preco_centavos >= 0)
);

CREATE TABLE modelos_oculos (
  id                  smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug                text NOT NULL UNIQUE,
  nome                text NOT NULL,
  categoria           text NOT NULL CHECK (categoria IN ('acetato','metal','misto','flutuante')),
  preco_base_centavos integer NOT NULL CHECK (preco_base_centavos > 0),
  cores               text[] NOT NULL,
  ativo               boolean NOT NULL DEFAULT true
);

CREATE TABLE lentes (
  slug               text PRIMARY KEY,
  nome               text NOT NULL,
  acrescimo_centavos integer NOT NULL CHECK (acrescimo_centavos >= 0),
  aceita_grau        boolean NOT NULL DEFAULT true
);

CREATE TYPE status_agendamento AS ENUM ('pendente','confirmado','concluido','cancelado');
CREATE TYPE status_pedido AS ENUM ('recebido','em_producao','enviado','entregue','cancelado');

CREATE TABLE agendamentos (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo       text NOT NULL UNIQUE,
  especialista_id smallint NOT NULL REFERENCES especialistas(id),
  servico_id      smallint NOT NULL REFERENCES servicos(id),
  modelo_id       smallint REFERENCES modelos_oculos(id),
  cliente_nome    text NOT NULL CHECK (char_length(cliente_nome) BETWEEN 2 AND 80),
  cliente_contato text NOT NULL CHECK (char_length(cliente_contato) BETWEEN 5 AND 120),
  inicio_em       timestamptz NOT NULL,
  fim_em          timestamptz NOT NULL,
  status          status_agendamento NOT NULL DEFAULT 'pendente',
  criado_em       timestamptz NOT NULL DEFAULT now(),
  CHECK (fim_em > inicio_em),
  -- A trava definitiva: mesmo que a aplicação erre, o banco recusa dois horários
  -- ativos que se cruzem para o mesmo especialista.
  CONSTRAINT sem_conflito EXCLUDE USING gist (
    especialista_id WITH =,
    tstzrange(inicio_em, fim_em, '[)') WITH &&
  ) WHERE (status IN ('pendente','confirmado'))
);
CREATE INDEX agendamentos_agenda ON agendamentos (especialista_id, inicio_em, fim_em);

CREATE TABLE pedidos (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo       text NOT NULL UNIQUE,
  chave_envio     uuid NOT NULL UNIQUE,
  cliente_nome    text NOT NULL CHECK (char_length(cliente_nome) BETWEEN 2 AND 80),
  cliente_contato text NOT NULL CHECK (char_length(cliente_contato) BETWEEN 5 AND 120),
  cidade          text NOT NULL CHECK (char_length(cidade) BETWEEN 2 AND 80),
  receita         text NOT NULL CHECK (receita IN ('sem_grau','enviar_depois','medir_na_calibracao')),
  total_centavos  integer NOT NULL CHECK (total_centavos > 0),
  status          status_pedido NOT NULL DEFAULT 'recebido',
  criado_em       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pedidos_recentes ON pedidos (criado_em DESC);

CREATE TABLE itens_pedido (
  id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id               uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  modelo_id               smallint NOT NULL REFERENCES modelos_oculos(id),
  cor                     text NOT NULL,
  lente_slug              text NOT NULL REFERENCES lentes(slug),
  quantidade              smallint NOT NULL CHECK (quantidade BETWEEN 1 AND 5),
  preco_unitario_centavos integer NOT NULL CHECK (preco_unitario_centavos > 0)
);
CREATE INDEX itens_por_pedido ON itens_pedido (pedido_id);

CREATE TABLE audit_logs (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  acao          text NOT NULL,
  ip_hash       text,
  metadata_json jsonb NOT NULL DEFAULT '{}',
  criado_em     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_recentes ON audit_logs (criado_em DESC);

-- Janela fixa de contagem por chave; no banco para valer com várias instâncias.
CREATE TABLE limites (
  chave    text NOT NULL,
  janela   timestamptz NOT NULL,
  contagem integer NOT NULL DEFAULT 1,
  PRIMARY KEY (chave, janela)
);
