# PENEDO INTELIGENTE · Roteiro de setup (GitHub + Supabase + Vercel)

## 1. Repositório no GitHub
1. Crie o repositório (sugestão: **privado**) `penedo-inteligente`.
2. Estrutura sugerida:
   ```
   /app            # front (Next.js ou Vite + React + TypeScript)
   /supabase
     /migrations   # 001_schema_penedo_inteligente.sql (arquivo anexo)
     /functions    # coletores: ibge, datasus, mds (Edge Functions)
   /docs           # roteiro de apresentação, política de acesso
   .env.example
   ```
3. Crie `.gitignore` com `.env*` e **nunca** faça commit de chaves.
4. Proteja a branch `main` (pull request obrigatório). Use `develop` para trabalho diário.

## 2. Supabase
1. Crie o projeto (região mais próxima, ex.: São Paulo).
2. Em **SQL Editor**, rode `001_schema_penedo_inteligente.sql`.
3. Em **Authentication → Providers**, deixe e-mail/senha. Desative o cadastro público (*Allow new users to sign up*) e crie os usuários por convite, ou deixe ativo: o trigger cria o perfil **inativo** e o admin ativa.
4. Cadastre o primeiro usuário e promova a admin com o SQL do final do arquivo.
5. Anote: `Project URL`, `anon key` (pública) e `service_role key` (**secreta, só no servidor**).

## 3. Variáveis de ambiente (`.env.example`)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # somente servidor/Edge Functions, nunca no navegador
```

## 4. Vercel
1. *Add New → Project* e importe o repositório do GitHub.
2. Cadastre as variáveis acima em *Settings → Environment Variables*.
3. Cada push em `main` publica em produção; cada pull request gera uma prévia.
4. Opcional: domínio da prefeitura (ex.: subdomínio do município) e HTTPS automático.

## 5. Perfis e o que cada um faz
| Perfil | Lê | Escreve |
|---|---|---|
| admin | tudo, inclusive auditoria | tudo (usuários, catálogos) |
| gestor | indicadores agregados | nada (visão executiva) |
| secretário | indicadores da sua secretaria | lança dados manuais da sua secretaria |
| analista | indicadores agregados | nada |
| auditor | log de auditoria e importações | nada |

## 6. Coletores de dados externos (fase 2 em diante)
- Rodam no **servidor** (Edge Functions agendadas com `pg_cron` ou Vercel Cron), usam a `service_role` e gravam em `observacoes` com `origem` = `ibge`, `datasus` ou `mds`, registrando cada execução em `importacoes`.
- Ordem sugerida: **IBGE** (população e malha) → **MDS agregado** (CadÚnico, Bolsa Família, SUAS) → **DataSUS agregado** (CNES, SIA, PNI).
- O painel lê **só do Supabase**, nunca direto das APIs externas.
- Confirme na documentação de cada fonte a URL, os termos de uso e o código oficial de Penedo antes de implementar.

## 7. Checklist de segurança e LGPD
- [ ] Só dados **agregados** no banco (sem nome, CPF, endereço).
- [ ] RLS ativo em todas as tabelas (já no SQL); teste com cada perfil.
- [ ] `service_role` apenas em variáveis de servidor.
- [ ] Autenticação em dois fatores para admin e gestores.
- [ ] Backup e retenção do `audit_log` definidos.
- [ ] Política de acesso e responsável (encarregado/DPO) formalizados na prefeitura.
- [ ] Dados identificados de Cadastro Único ou SUS **fora** do escopo, salvo base legal e solicitação formal.

## 8. Ordem de entrega
1. Repositório + Supabase + login com perfis.
2. Telas de lançamento de dados das secretarias.
3. Painel lendo do banco no lugar dos dados sintéticos.
4. Coletores: IBGE, depois MDS e DataSUS.
5. Governança com auditoria real e relatórios.
