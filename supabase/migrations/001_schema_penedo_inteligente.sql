-- PENEDO INTELIGENTE · Esquema inicial (Supabase / PostgreSQL 15+)
-- Princípios: dados AGREGADOS apenas (sem nome, CPF ou endereço), minimização (LGPD),
-- acesso por perfil via RLS e trilha de auditoria. Rode no SQL Editor do Supabase.

-- ========== 1. TIPOS ==========
create type app_role as enum ('admin','gestor','secretario','analista','auditor');
create type origem_dado as enum ('manual','ibge','datasus','mds','outro');
create type classificacao as enum ('publica','interna','restrita');

-- ========== 2. TABELAS ==========
create table secretarias (
  id serial primary key,
  slug text unique not null,           -- ex.: saude, desenvolvimento-social
  nome text not null
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text,
  role app_role not null default 'analista',
  secretaria_id int references secretarias(id),
  ativo boolean not null default false, -- novo usuário só acessa após ativação por admin
  criado_em timestamptz not null default now()
);

create table territorios (
  id serial primary key,
  nome text not null,
  tipo text not null check (tipo in ('bairro','povoado','municipio')),
  codigo_ibge text,                     -- preencher com o código oficial (confirmar na API de Localidades)
  ativo boolean not null default true
);

create table fontes (
  id serial primary key,
  nome text not null,                   -- ex.: IBGE Agregados, DataSUS CNES, MDS Cadastro Único
  secretaria_id int references secretarias(id),
  origem origem_dado not null,
  classificacao classificacao not null default 'interna',
  status text not null default 'pendente',
  ultima_atualizacao timestamptz,
  descricao text
);

create table indicadores (
  id serial primary key,
  codigo text unique not null,          -- ex.: pop_total, bf_familias, sus_atendimentos
  nome text not null,
  unidade text,
  area text not null check (area in ('demografia','saude','social','educacao','ambiente')),
  secretaria_id int references secretarias(id),   -- secretaria dona do indicador
  fonte_id int references fontes(id)
);

create table observacoes (
  id bigserial primary key,
  indicador_id int not null references indicadores(id),
  territorio_id int references territorios(id),   -- null = município inteiro
  periodo date not null,                          -- 1º dia do mês/ano de referência
  valor numeric not null,
  origem origem_dado not null default 'manual',
  fonte_id int references fontes(id),
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique nulls not distinct (indicador_id, territorio_id, periodo, origem)
);
create index on observacoes (indicador_id, periodo);
create index on observacoes (territorio_id);

create table importacoes (
  id bigserial primary key,
  fonte_id int references fontes(id),
  origem origem_dado not null,
  status text not null default 'iniciada' check (status in ('iniciada','ok','erro')),
  linhas int,
  erro text,
  iniciado_em timestamptz not null default now(),
  concluido_em timestamptz
);

create table audit_log (
  id bigserial primary key,
  usuario_id uuid,
  acao text not null,                   -- insert, update, delete, login, consulta, exportacao
  tabela text,
  registro_id text,
  detalhes jsonb,
  criado_em timestamptz not null default now()
);

-- ========== 3. FUNÇÕES AUXILIARES ==========
create or replace function app_role() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and ativo
$$;

create or replace function app_secretaria() returns int
language sql stable security definer set search_path = public as $$
  select secretaria_id from profiles where id = auth.uid() and ativo
$$;

-- Cria o perfil (INATIVO) ao cadastrar usuário no Auth
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nome) values (new.id, new.raw_user_meta_data->>'nome');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Auditoria automática de escritas
create or replace function log_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (usuario_id, acao, tabela, registro_id, detalhes)
  values (auth.uid(), lower(tg_op), tg_table_name,
          coalesce((case when tg_op='DELETE' then old.id else new.id end)::text,''),
          case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger audit_observacoes after insert or update or delete on observacoes
  for each row execute function log_audit();
create trigger audit_profiles after insert or update or delete on profiles
  for each row execute function log_audit();

-- ========== 4. RLS ==========
alter table secretarias   enable row level security;
alter table profiles      enable row level security;
alter table territorios   enable row level security;
alter table fontes        enable row level security;
alter table indicadores   enable row level security;
alter table observacoes   enable row level security;
alter table importacoes   enable row level security;
alter table audit_log     enable row level security;

-- Catálogos: qualquer usuário ATIVO lê; só admin escreve
do $$ declare t text; begin
  foreach t in array array['secretarias','territorios','fontes','indicadores'] loop
    execute format('create policy "%1$s_ler" on %1$s for select to authenticated using (app_role() is not null)', t);
    execute format('create policy "%1$s_admin" on %1$s for all to authenticated using (app_role()=''admin'') with check (app_role()=''admin'')', t);
  end loop;
end $$;

-- Perfis: cada um vê o seu; admin vê e altera todos (ninguém muda o próprio papel)
create policy profiles_proprio on profiles for select to authenticated using (id = auth.uid());
create policy profiles_admin   on profiles for all    to authenticated
  using (app_role()='admin') with check (app_role()='admin');

-- Observações
--  · admin, gestor e analista: leem tudo (somente dados agregados)
--  · secretário: lê e escreve apenas indicadores da própria secretaria
create policy obs_ler_geral on observacoes for select to authenticated
  using (app_role() in ('admin','gestor','analista'));
create policy obs_ler_secretario on observacoes for select to authenticated
  using (app_role()='secretario' and exists (
    select 1 from indicadores i where i.id = indicador_id and i.secretaria_id = app_secretaria()));
create policy obs_escrever_secretario on observacoes for insert to authenticated
  with check (app_role()='secretario' and origem='manual' and criado_por = auth.uid()
    and exists (select 1 from indicadores i where i.id = indicador_id and i.secretaria_id = app_secretaria()));
create policy obs_editar_secretario on observacoes for update to authenticated
  using (app_role()='secretario' and origem='manual' and exists (
    select 1 from indicadores i where i.id = indicador_id and i.secretaria_id = app_secretaria()))
  with check (origem='manual');
create policy obs_admin on observacoes for all to authenticated
  using (app_role()='admin') with check (app_role()='admin');

-- Importações e auditoria: admin e auditor leem. Gravação das importações é feita pelo
-- backend com a service_role (que ignora RLS). Ninguém altera ou apaga o audit_log.
create policy imp_ler on importacoes for select to authenticated using (app_role() in ('admin','auditor'));
create policy audit_ler on audit_log for select to authenticated using (app_role() in ('admin','auditor'));

-- ========== 5. DADOS INICIAIS (ajuste à realidade de Penedo) ==========
insert into secretarias (slug, nome) values
  ('saude','Secretaria Municipal de Saúde'),
  ('desenvolvimento-social','Secretaria Municipal de Desenvolvimento Social'),
  ('educacao','Secretaria Municipal de Educação'),
  ('meio-ambiente','Secretaria Municipal de Meio Ambiente');

insert into territorios (nome, tipo) values ('Penedo (município)','municipio');
-- Cadastre bairros e povoados reais pelo painel do admin, com o código oficial quando houver.

insert into indicadores (codigo, nome, unidade, area, secretaria_id) values
  ('pop_total','População estimada','pessoas','demografia',null),
  ('cadunico_familias','Famílias no Cadastro Único','famílias','social',(select id from secretarias where slug='desenvolvimento-social')),
  ('bf_familias','Famílias beneficiárias do Bolsa Família','famílias','social',(select id from secretarias where slug='desenvolvimento-social')),
  ('sus_atendimentos','Atendimentos na atenção básica','atendimentos','saude',(select id from secretarias where slug='saude')),
  ('sus_vacinacao','Cobertura vacinal','%','saude',(select id from secretarias where slug='saude'));

-- Primeiro admin: cadastre-se pelo app e depois rode (troque o e-mail):
-- update profiles set role='admin', ativo=true where id = (select id from auth.users where email='SEU_EMAIL');
