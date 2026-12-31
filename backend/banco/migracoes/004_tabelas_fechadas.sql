-- O Supabase publica as tabelas do esquema public numa API própria, que responde a quem tiver a chave pública do projeto.
-- O site não usa essa API: fala com o banco só pelo servidor, como dono das tabelas. Aqui ela fica fechada por dois lados:
-- sem política de linha nenhuma outra conta lê ou grava, e as contas da API perdem as permissões, também nas tabelas futuras.
ALTER TABLE especialistas  ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicos       ENABLE ROW LEVEL SECURITY;
ALTER TABLE modelos_oculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE lentes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE agendamentos   ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE itens_pedido   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE limites        ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS migracoes ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE conta text;
BEGIN
  FOR conta IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', conta);
    EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', conta);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', conta);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', conta);
  END LOOP;
END $$;
