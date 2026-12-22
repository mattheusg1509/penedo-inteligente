# Layout novo e dados públicos

## O que mudou
- **Página pública** (`/`): retrato de Penedo com indicadores oficiais, cada um com selo, fonte, período de referência e data da coleta. Comparação com Alagoas só quando os dois são do mesmo ano.
- **Fontes e método** (`/metodologia`): princípios, selos, catálogo de fontes com periodicidade, defasagem e situação, e o resultado da última coleta.
- **Entrar** (`/entrar`) e **painel interno** (`/painel`, `/mapa`, `/cruzamento`, `/lancamento`, `/usuarios`): mesmo controle de acesso de antes, com layout novo. O Painel mostra todos os indicadores em cartões com a origem de cada número; o mapa usa o contorno da coleta pública quando a tabela `geometrias` ainda está vazia.

## Atualizar os dados públicos
```
npm run coletar
```
Gera `src/data/publicos.json` (IBGE, IBGE Cidades, InfoDengue, DataSUS CNES e malha do IBGE) e imprime um resumo. Depois, publique de novo (push na `main` → Vercel). Se uma fonte falhar, o número anterior é mantido com aviso no cartão; nada é estimado.

## Regras do conteúdo
1. Nenhum número vai para a tela sem fonte, período e data da coleta.
2. Selos: dado oficial, cálculo sobre dado oficial (com a conta escrita), índice próprio, dado de outra instituição e registro da secretaria.
3. Ausente aparece como "—", nunca como zero.
4. As fontes e a situação de cada uma ficam em `src/data/catalogo.ts`. Quando revisar um endpoint, atualize `FONTES_TESTADAS_EM`.

## Visual
Tema escuro com o azul e o âmbar da identidade original, contraste validado (WCAG AA ou melhor). Fontes: Sora (títulos), Inter (texto) e JetBrains Mono (rótulos). Efeitos: entrada ao rolar, números que contam, barras que preenchem, mini-curvas e contorno do município desenhados, luz que acompanha o mouse nos cartões e indicador de dado atualizado.

## Relayout para leigos (09/12/2026)

Público principal: servidores e moradores sem costume com dados. Regras do novo desenho:

- **Pergunta → número → desenho → sinal → explicação → fonte.** Cada indicador virou uma pergunta em linguagem comum (`src/data/historias.ts`); os valores continuam vindo só de `publicos.json`.
- **Desenhos simples** (`src/components/Resposta.tsx`): bonecos (população), quadradinhos de 100 (taxas em %), régua de 0 a 10 (IDEB), barras Penedo × Alagoas no mesmo ano, colunas por ano e barras por semana (dengue). Uma cor para Penedo, cinza para Alagoas, rótulo escrito, dica ao passar o mouse ou focar.
- **Sinal com ícone e texto** ("✓ Melhor", "! Pior", "= Igual") por regra fixa: mesmo ano, sentido do indicador. Quando o ano de Alagoas é outro, o próprio sinal diz o ano.
- **Contas que traduzem o número** (selo "Conta simples", conta escrita): receita por morador, estabelecimentos de saúde por mil moradores, salário médio em reais, área em campos de futebol.
- **Assuntos em abas** (`?assunto=saude` no endereço, setas do teclado funcionam). No celular as 5 abas ficam todas visíveis.
- **Modo claro e escuro**: claro é o padrão (ou segue o sistema); a escolha fica salva em `localStorage` na chave `penedo.tema`. Script síncrono no `index.html` evita piscar. Tokens por papel em `styles.css` (`*-fill` para preenchimento, `*-tx` para texto), contraste AA medido nos dois temas. Gráficos do Recharts pegam as cores de `useCoresGrafico()`.
- **Efeitos da Biblioteca de Efeitos**: ScrollStepper canônico no "Como funciona", reveal com fix de load, count-up, barras que enchem, contorno desenhado, brilho no botão. Troca de aba usa animação CSS pura (não depende de IntersectionObserver).
- **Painel interno**: menu com uma linha explicando cada item, filtro por área, frase automática sobre a evolução ("subiu X% desde…"), tabela recolhida, "Comparar dois números" com resultado escrito em português.

## Painel de dados oficiais (22/12/2026)

- `npm run painel` (scripts/montar-painel.mjs) gera `src/data/painel.json`: ~400 indicadores de Penedo com série, Alagoas, Brasil, 6ª Região de Saúde, os 102 municípios (posição) e os vizinhos.
- Fontes: base do observatório Planejare Dados (planejareconsultoria.com.br/dados/data, 17 fontes: DATASUS SIM/SINASC/SIH/SIA/CNES/SINAN, SISAB, vacinação, FNS, SIOPS, SICONFI, CGU, ANS, InfoDengue, MDS, IBGE) e IBGE Cidades (Censo Escolar e IDEB/INEP).
- Leituras por regra (mesmos limiares do observatório): ≥20% pior que AL = alerta; 10–20% = atenção; ≥10% melhor = ponto forte; variação ≥10% em 3 períodos = melhora/piora. Contagem não se compara com o estado; período incompleto fica de fora.
- Telas: `/` (resumo e leitura em um minuto), `/dados/:assunto` (saude, educacao, assistencia, economia, saneamento, populacao), `/indicador/:id` (ficha com linha do tempo, posição entre os 102, vizinhos, tabela e fonte), `/indicadores` (busca).
- Nomes curtos dos cartões: `CURTOS` em src/lib/painel.ts. Destaques e grupos: src/data/assuntos.ts.
