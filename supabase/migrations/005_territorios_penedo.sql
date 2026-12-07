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
