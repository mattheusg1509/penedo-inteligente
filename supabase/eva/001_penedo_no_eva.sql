-- PENEDO INTELIGENTE dentro do banco do EVA (schema penedo, mesmo login da suíte)
create schema if not exists penedo;
set local search_path = penedo, public;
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
language sql stable security definer set search_path = penedo as $$
  select role from profiles where id = auth.uid() and ativo
$$;

create or replace function app_secretaria() returns int
language sql stable security definer set search_path = penedo as $$
  select secretaria_id from profiles where id = auth.uid() and ativo
$$;

-- Cria o perfil (INATIVO) ao cadastrar usuário no Auth
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = penedo as $$
begin
  if coalesce(new.raw_user_meta_data,'{}'::jsonb) ->> 'produto' is distinct from 'penedo' then return new; end if;
  insert into profiles (id, nome) values (new.id, new.raw_user_meta_data->>'nome') on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created_penedo after insert on auth.users
  for each row execute function penedo.handle_new_user();

-- Quem já tem conta no EVA e entra no Penedo pela 1a vez pede acesso (perfil inativo)
create or replace function pedir_acesso(p_nome text default null) returns void
language plpgsql security definer set search_path = penedo as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  insert into profiles (id, nome) values (auth.uid(), coalesce(p_nome, (select raw_user_meta_data->>'nome' from auth.users where id = auth.uid())))
  on conflict (id) do nothing;
end $$;
revoke all on function pedir_acesso(text) from public, anon;
grant execute on function pedir_acesso(text) to authenticated;

-- Auditoria automática de escritas
create or replace function log_audit() returns trigger
language plpgsql security definer set search_path = penedo as $$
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


-- Coordenadas dos territórios, geometria do município e fonte IBGE
alter table territorios add column if not exists latitude  numeric;
alter table territorios add column if not exists longitude numeric;

create table if not exists geometrias (
  codigo_ibge text primary key,
  geojson jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table geometrias enable row level security;
create policy geometrias_ler on geometrias for select to authenticated using (app_role() is not null);
create policy geometrias_admin on geometrias for all to authenticated
  using (app_role()='admin') with check (app_role()='admin');

update territorios set codigo_ibge = '2706703' where tipo = 'municipio' and codigo_ibge is null;

insert into fontes (nome, origem, classificacao, descricao)
select 'IBGE – Agregados e Malhas', 'ibge', 'publica', 'População estimada e malha municipal de Penedo'
where not exists (select 1 from fontes where nome = 'IBGE – Agregados e Malhas');
-- Bairros/povoados: cadastre no painel do Supabase (Table Editor) com latitude/longitude reais.

-- Fonte MDS (MI Social) e mapeamento campo da API -> indicador
insert into fontes (nome, origem, classificacao, descricao)
select 'MDS – MI Social (agregado municipal)', 'mds', 'publica', 'Cadastro Único, Bolsa Família e rede SUAS (CRAS/CREAS) por município e mês'
where not exists (select 1 from fontes where nome = 'MDS – MI Social (agregado municipal)');

create table if not exists mds_mapeamento (
  campo text primary key,                          -- nome do campo na API (use o modo "descobrir" do coletor)
  indicador_codigo text not null references indicadores(codigo),
  multiplicador numeric not null default 1,
  ativo boolean not null default true
);
alter table mds_mapeamento enable row level security;
create policy mds_map_ler on mds_mapeamento for select to authenticated using (app_role() in ('admin','analista'));
create policy mds_map_admin on mds_mapeamento for all to authenticated
  using (app_role()='admin') with check (app_role()='admin');

-- Indicadores sociais (ajuste nomes/unidades); os campos da API são mapeados depois da descoberta
insert into indicadores (codigo, nome, unidade, area, secretaria_id)
select v.codigo, v.nome, v.unidade, 'social', (select id from secretarias where slug='desenvolvimento-social')
from (values
  ('cras_unidades','Unidades CRAS','unidades'),
  ('creas_unidades','Unidades CREAS','unidades'),
  ('bpc_beneficiarios','Beneficiários do BPC','pessoas')
) as v(codigo, nome, unidade)
on conflict (codigo) do nothing;

-- EXEMPLO (preencher depois de descobrir os nomes reais dos campos):
-- insert into mds_mapeamento (campo, indicador_codigo) values ('<campo_da_api>', 'bf_familias');

-- Fonte DataSUS (API de Dados Abertos da Saúde, CNES) e indicador de estabelecimentos
insert into fontes (nome, origem, classificacao, descricao)
select 'DataSUS – CNES (Dados Abertos da Saúde)', 'datasus', 'publica', 'Estabelecimentos de saúde cadastrados no município (agregado)'
where not exists (select 1 from fontes where nome = 'DataSUS – CNES (Dados Abertos da Saúde)');

insert into indicadores (codigo, nome, unidade, area, secretaria_id)
values ('cnes_estabelecimentos', 'Estabelecimentos de saúde no CNES', 'estabelecimentos', 'saude',
        (select id from secretarias where slug='saude'))
on conflict (codigo) do nothing;

-- PENEDO INTELIGENTE · Cadastro de bairros e povoados
-- Rode uma vez no SQL Editor (New query). Latitude/longitude ficam VAZIAS de propósito:
-- preencha com coordenadas reais (Google Maps) usando o modelo no final do arquivo.
-- Território sem coordenada funciona no Cruzamento, mas não aparece no mapa.

insert into territorios (nome, tipo)
select v.nome, v.tipo
from (values
  -- Bairros
  ('Centro','bairro'),
  ('Senhor do Bonfim','bairro'),
  ('Santo Antônio','bairro'),
  ('Santa Luzia','bairro'),
  ('Santa Izabel','bairro'),
  ('Raimundo Marinho','bairro'),
  ('Dom Constantino','bairro'),
  ('Vila Matias','bairro'),
  ('Santa Cecília','bairro'),
  ('Nossa Senhora de Fátima','bairro'),
  ('Centro Histórico','bairro'),
  -- Povoados
  ('Tabuleiro dos Negros','povoado'),
  ('Sítio Nazário (Embrapa)','povoado'),
  ('Cerquinha das Laranjas','povoado'),
  ('Campo Redondo','povoado'),
  ('Ponta Mofina','povoado'),
  ('Ilha das Canas','povoado'),
  ('Marizeiro','povoado'),
  ('Itaporanga','povoado'),
  ('Tapera','povoado'),
  ('Campo Grande','povoado'),
  ('Santa Margarida','povoado'),
  ('Santa Amélia','povoado'),
  ('Ilha do Jegue','povoado'),
  ('Cooperativa 1','povoado'),
  ('Cooperativa 2','povoado'),
  ('Conrado','povoado'),
  ('Pescoço','povoado'),
  ('Imbira','povoado'),
  ('Marituba do Peixe','povoado'),
  ('Marituba de Cima','povoado'),
  ('Capela','povoado'),
  ('Riacho do Pedro','povoado'),
  ('Murici','povoado'),
  ('Peixoto','povoado'),
  ('Ponta da Vargem','povoado'),
  ('Marcação','povoado'),
  ('Manimbu','povoado'),
  ('Taquari','povoado'),
  ('Prosperidade','povoado'),
  ('Palmeira-Alta','povoado'),
  ('Gulandim','povoado')
) as v(nome, tipo)
where not exists (select 1 from territorios t where t.nome = v.nome);

-- ===== MODELO PARA PREENCHER COORDENADAS (rode depois, em outra query) =====
-- Troque pelos valores reais; vários de uma vez:
-- update territorios t set latitude = v.lat, longitude = v.lon
-- from (values
--   ('Centro Histórico', -10.0000, -36.0000),
--   ('Tabuleiro dos Negros', -10.0000, -36.0000)
-- ) as v(nome, lat, lon)
-- where t.nome = v.nome;

-- PENEDO INTELIGENTE · Coordenadas dos territórios (fonte: arquivo enviado pelo usuário)
-- Rode DEPOIS de 005_territorios_penedo.sql. Coordenadas de bairros são aproximadas (pontos de referência).
-- Sem coordenada (ainda): Vila Matias, Santa Cecília, Nossa Senhora de Fátima, Sítio Nazário (Embrapa),
-- Tapera, Ilha do Jegue, Ponta da Vargem, Manimbu, Taquari, Gulandim.
update territorios t set latitude = v.lat, longitude = v.lon
from (values
  ('Centro', -10.2874, -36.5824),
  ('Senhor do Bonfim', -10.289, -36.57),
  ('Santo Antônio', -10.282, -36.579),
  ('Santa Luzia', -10.278, -36.565),
  ('Santa Izabel', -10.265, -36.557),
  ('Raimundo Marinho', -10.276, -36.546),
  ('Dom Constantino', -10.2854, -36.5504),
  ('Centro Histórico', -10.2891, -36.5826),
  ('Tabuleiro dos Negros', -10.197361, -36.592086),
  ('Cerquinha das Laranjas', -10.31163, -36.52344),
  ('Campo Redondo', -10.257934, -36.550998),
  ('Ponta Mofina', -10.38125, -36.55261),
  ('Ilha das Canas', -10.41426, -36.52696),
  ('Marizeiro', -10.227523, -36.607828),
  ('Itaporanga', -10.225287, -36.569239),
  ('Campo Grande', -10.200993, -36.510954),
  ('Santa Margarida', -10.084444, -36.445407),
  ('Santa Amélia', -10.294867, -36.521328),
  ('Cooperativa 1', -10.27136, -36.535642),
  ('Cooperativa 2', -10.26491, -36.506454),
  ('Conrado', -10.11982, -36.45082),
  ('Pescoço', -10.14915, -36.36637),
  ('Imbira', -10.0943, -36.42238),
  ('Marituba do Peixe', -10.28953, -36.391437),
  ('Marituba de Cima', -10.265072, -36.407257),
  ('Capela', -10.324008, -36.486129),
  ('Riacho do Pedro', -10.32073, -36.46019),
  ('Murici', -10.316358, -36.430933),
  ('Peixoto', -10.292513, -36.530098),
  ('Marcação', -10.318273, -36.443083),
  ('Prosperidade', -10.150562, -36.415348),
  ('Palmeira-Alta', -10.11588, -36.39176)
) as v(nome, lat, lon)
where t.nome = v.nome;



grant usage on schema penedo to authenticated;
grant select, insert, update, delete on all tables in schema penedo to authenticated;
grant usage, select on all sequences in schema penedo to authenticated;
revoke execute on function penedo.app_role(), penedo.app_secretaria() from anon;
