# PENEDO INTELIGENTE · Instalação e execução (Windows)

Tempo estimado: 40 a 60 minutos na primeira vez.
Os instaladores precisam ser baixados dos sites oficiais (não vêm neste ZIP).

## 1. O que instalar
| Item | Para quê | Onde baixar |
|---|---|---|
| Node.js **LTS** (v20 ou superior) | rodar o projeto (inclui o `npm`) | https://nodejs.org |
| Git | versionar e enviar ao GitHub | https://git-scm.com |
| VS Code (opcional, recomendado) | editar o código | https://code.visualstudio.com |

Contas gratuitas: **GitHub** (github.com), **Supabase** (supabase.com) e **Vercel** (vercel.com; entre com o GitHub).

Confirme a instalação abrindo o **PowerShell** e rodando:
```
node -v
npm -v
git --version
```

## 2. Preparar o projeto
1. Extraia o ZIP, por exemplo em `C:\projetos\penedo-inteligente`.
2. No PowerShell:
```
cd C:\projetos\penedo-inteligente
npm install
```

## 3. Criar o banco no Supabase
1. Em supabase.com, crie um **New project** (guarde a senha do banco; escolha a região São Paulo).
2. Abra **SQL Editor → New query**, cole e execute, **nesta ordem**, o conteúdo de:
   1. `supabase/migrations/001_schema_penedo_inteligente.sql`
   2. `supabase/migrations/002_territorios_geo_e_ibge.sql`
   3. `supabase/migrations/003_mds.sql`
   4. `supabase/migrations/004_datasus.sql`
3. Em **Project Settings → API**, copie a **Project URL** e a chave **anon public**.
4. Na pasta do projeto: `copy .env.example .env` e preencha:
```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon
```
(Nunca use a chave `service_role` neste arquivo.)

## 4. Rodar no seu computador
```
npm run dev
```
Abra http://localhost:5173.

1. Clique em **Criar conta** e cadastre-se com seu e-mail.
2. No Supabase, **SQL Editor**, torne-se administrador (troque o e-mail):
```
update profiles set role='admin', ativo=true
where id = (select id from auth.users where email='SEU_EMAIL');
```
3. Saia e entre de novo. Você verá Painel, Território, Cruzamento, Lançar dados e Usuários.
4. Em **Usuários**, ative os demais servidores e defina perfil e secretaria de cada um.

Se o Supabase exigir confirmação por e-mail, confirme pelo link recebido ou desative em **Authentication → Providers → Email → Confirm email** durante os testes.

## 5. Cadastrar territórios
No Supabase, **Table Editor → territorios**, inclua bairros e povoados reais (nome, tipo `bairro` ou `povoado`, latitude e longitude). Eles aparecem no mapa.

## 6. Coletores de dados (IBGE e MDS)
Rode no PowerShell, na pasta do projeto:
```
npx supabase login
npx supabase link --project-ref SEU_REF
npx supabase secrets set CRON_SECRET=escolha-uma-senha-longa
npx supabase functions deploy coletor-ibge --no-verify-jwt
npx supabase functions deploy coletor-mds --no-verify-jwt
npx supabase functions deploy coletor-datasus --no-verify-jwt
```
(`SEU_REF` é o código na URL do projeto: https://SEU_REF.supabase.co.)

Executar o IBGE (população e contorno do município):
```
Invoke-RestMethod -Method Post -Uri "https://SEU_REF.supabase.co/functions/v1/coletor-ibge" -Headers @{"x-cron-secret"="escolha-uma-senha-longa"}
```
Executar o MDS, primeiro descobrindo os campos:
```
Invoke-RestMethod -Method Post -Uri "https://SEU_REF.supabase.co/functions/v1/coletor-mds?modo=descobrir" -Headers @{"x-cron-secret"="escolha-uma-senha-longa"}
```
Depois de mapear os campos em `mds_mapeamento` (veja o README), use `?modo=coletar`.
Confira o resultado na tabela `importacoes` e no Painel.

Executar o DataSUS (estabelecimentos do CNES). Primeiro a amostra, para conferir se a API respondeu:
```
Invoke-RestMethod -Method Post -Uri "https://SEU_REF.supabase.co/functions/v1/coletor-datasus?modo=amostra" -Headers @{"x-cron-secret"="escolha-uma-senha-longa"}
Invoke-RestMethod -Method Post -Uri "https://SEU_REF.supabase.co/functions/v1/coletor-datasus?modo=coletar" -Headers @{"x-cron-secret"="escolha-uma-senha-longa"}
```

### Checklist de teste das APIs
| API | Chamada | Sucesso quando |
|---|---|---|
| IBGE | `coletor-ibge` | retorna `ok: true`; Painel mostra "População estimada"; Território mostra o contorno |
| MDS | `?modo=descobrir`, depois mapear, depois `?modo=coletar` | lista de campos aparece; após o mapeamento, `ok: true` e dados no Painel |
| DataSUS | `?modo=amostra`, depois `?modo=coletar` | amostra traz estabelecimentos; coleta retorna `ok: true` |
Em qualquer falha, veja a coluna `erro` da tabela `importacoes` (ou a resposta do comando) e me envie.

## 7. Enviar ao GitHub
1. Em github.com, crie um repositório **privado** `penedo-inteligente` (sem README).
2. No PowerShell:
```
git init
git add .
git commit -m "Primeira versão"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/penedo-inteligente.git
git push -u origin main
```
O `.gitignore` já impede o envio do arquivo `.env`.

## 8. Publicar na Vercel
1. Em vercel.com: **Add New → Project** e importe o repositório.
2. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Clique em **Deploy**. O arquivo `vercel.json` já faz as rotas funcionarem.
4. No Supabase, em **Authentication → URL Configuration**, coloque o endereço da Vercel em *Site URL* e em *Redirect URLs*.

## 9. Problemas comuns
- **Tela em branco ou erro de URL:** o `.env` está vazio ou sem reiniciar o `npm run dev`.
- **"Aguardando ativação":** o usuário ainda não foi ativado (passo 4.2 ou 4.4).
- **Painel sem dados:** nenhum dado foi lançado ou coletado ainda; é esperado no início.
- **Mapa sem contorno:** execute o coletor do IBGE (passo 6).
- **Erro do coletor IBGE ou MDS:** veja a coluna `erro` na tabela `importacoes`. Os endereços das APIs externas não foram testados e podem precisar de ajuste.
- **`npm run build` com erro de tipo:** envie a mensagem para ajuste.

## 10. Segurança
- Nunca publique o `.env` nem a chave `service_role`.
- Use somente dados agregados (sem nome, CPF ou endereço de pessoas).
- Ative autenticação em dois fatores nas contas GitHub, Supabase e Vercel.
