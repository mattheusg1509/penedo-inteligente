-- Penedo Inteligente no EVA · assistente e primeiros números internos
-- Já aplicado no projeto EVA (Planejare OS). Este arquivo é o registro.

-- 1) Limite diário do assistente (função penedo-assistente)
create table if not exists penedo.assistente_uso (
  dia date not null,
  origem text not null,          -- 'total' ou o hash do endereço de quem perguntou
  n int not null default 0,
  primary key (dia, origem)
);
alter table penedo.assistente_uso enable row level security;  -- sem política: só a chave de serviço lê e grava

create or replace function penedo.assistente_permitir(p_origem text, p_limite_origem integer default 30, p_limite_total integer default 300)
 returns boolean language plpgsql security definer set search_path to 'penedo'
as $function$
declare v_dia date := (now() at time zone 'America/Maceio')::date; v_o int; v_t int;
begin
  insert into assistente_uso (dia, origem, n) values (v_dia, 'total', 1)
    on conflict (dia, origem) do update set n = assistente_uso.n + 1 returning n into v_t;
  insert into assistente_uso (dia, origem, n) values (v_dia, left(p_origem, 64), 1)
    on conflict (dia, origem) do update set n = assistente_uso.n + 1 returning n into v_o;
  return v_t <= p_limite_total and v_o <= p_limite_origem;
end $function$;

revoke all on function penedo.assistente_permitir(text, integer, integer) from public, anon, authenticated;
grant execute on function penedo.assistente_permitir(text, integer, integer) to service_role;
grant usage on schema penedo to service_role;

-- 2) Primeiros números do painel interno (22/12/2026)
-- Três indicadores internos têm correspondência exata no painel de dados oficiais
-- (src/data/painel.json): pop_total = pop.total (IBGE), cadunico_familias = mds.cad_familias e
-- bf_familias = mds.pbf_familias (MDS). A série de 2015 a 2026 de cada um foi gravada em
-- penedo.observacoes com a origem do órgão ('ibge' ou 'mds'), município inteiro.
-- Os outros seis indicadores ficam sem dado até a secretaria lançar ou o coletor rodar.
-- Para desfazer: delete from penedo.observacoes where origem in ('ibge','mds') and territorio_id is null;
