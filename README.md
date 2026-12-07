# PENEDO INTELIGENTE
Front React + TypeScript + Vite com Supabase (login por perfil, painel e lançamento de dados).
1. Rode `supabase/migrations/001_schema_penedo_inteligente.sql` no Supabase.
2. `cp .env.example .env` e preencha URL e anon key.
3. `npm install && npm run dev`.
4. Deploy: importe o repositório na Vercel e cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
Veja `docs/SETUP_penedo_inteligente.md`.

## Fase 2: IBGE, mapa e cruzamento
- Rode também `supabase/migrations/002_territorios_geo_e_ibge.sql`.
- Coletor: `supabase functions deploy coletor-ibge --no-verify-jwt` e `supabase secrets set CRON_SECRET=...`.
- Execute: `curl -X POST -H "x-cron-secret: ..." https://<projeto>.supabase.co/functions/v1/coletor-ibge`.
- Confirme na documentação do IBGE o agregado e a variável de população (`IBGE_AGREGADO`, `IBGE_VARIAVEL`).
- Cadastre bairros/povoados reais em `territorios` com latitude e longitude para aparecerem no mapa.

## Fase 3: MDS (Cadastro Único, Bolsa Família, SUAS)
1. Rode `supabase/migrations/003_mds.sql`.
2. Deploy: `supabase functions deploy coletor-mds --no-verify-jwt`.
3. Descobrir campos: `curl -X POST -H "x-cron-secret: ..." "https://<projeto>.supabase.co/functions/v1/coletor-mds?modo=descobrir"`.
4. Mapeie os campos escolhidos em `mds_mapeamento` (campo da API → código do indicador, ex.: `bf_familias`).
5. Coletar: mesma URL com `?modo=coletar`. Valores 0 são ignorados (a API usa 0 para meses não publicados).
6. Confirme o endpoint (`MDS_ENDPOINT`) e o formato de `anomes_s` na primeira execução.

## Fase 4: DataSUS (CNES)
- Rode `supabase/migrations/004_datasus.sql` e faça o deploy de `coletor-datasus`.
- `?modo=amostra` mostra a resposta crua da API; `?modo=coletar` grava o total de estabelecimentos (indicador `cnes_estabelecimentos`).
- Ajustes por variáveis de ambiente da função: `DATASUS_BASE`, `DATASUS_PARAM_MUNICIPIO`, `DATASUS_PAGE`.
- Produção (SIA/SIH) e vacinação (PNI) ficam para a próxima etapa.
