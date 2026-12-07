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
