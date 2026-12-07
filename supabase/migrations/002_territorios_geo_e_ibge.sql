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
