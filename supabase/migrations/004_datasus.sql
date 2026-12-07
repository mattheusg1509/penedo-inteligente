-- Fonte DataSUS (API de Dados Abertos da Saúde, CNES) e indicador de estabelecimentos
insert into fontes (nome, origem, classificacao, descricao)
select 'DataSUS – CNES (Dados Abertos da Saúde)', 'datasus', 'publica', 'Estabelecimentos de saúde cadastrados no município (agregado)'
where not exists (select 1 from fontes where nome = 'DataSUS – CNES (Dados Abertos da Saúde)');

insert into indicadores (codigo, nome, unidade, area, secretaria_id)
values ('cnes_estabelecimentos', 'Estabelecimentos de saúde no CNES', 'estabelecimentos', 'saude',
        (select id from secretarias where slug='saude'))
on conflict (codigo) do nothing;
