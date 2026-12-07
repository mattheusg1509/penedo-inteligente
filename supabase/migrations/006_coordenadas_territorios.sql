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

-- Conferência: deve listar apenas os 10 territórios sem coordenada acima.
select nome, tipo from territorios where tipo <> 'municipio' and latitude is null order by tipo, nome;
