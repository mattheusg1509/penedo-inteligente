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
