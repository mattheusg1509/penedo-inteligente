// Coleta os dados públicos de Penedo-AL usados na vitrine e no painel e grava src/data/publicos.json.
// Uso: node scripts/coletar-dados-publicos.mjs
// Regras (observatório de dados públicos):
//  - todo número sai com fonte, período de referência e data da coleta;
//  - ausente não é zero: valores "-", "...", "X" viram null;
//  - se uma fonte falhar, o número anterior é mantido e marcado com o aviso da falha (nada é estimado).
import { readFile, writeFile, mkdir } from "node:fs/promises";

const IBGE7 = "2706703", IBGE6 = "270670", UF = "27";
const SAIDA = new URL("../src/data/publicos.json", import.meta.url);
const hoje = new Date();
const agora = hoje.toISOString();

const vazio = (v) => v == null || ["-", "...", "..", "X", ""].includes(String(v).trim());
const num = (v) => (vazio(v) ? null : Number(v));

async function json(url, tentativas = 3) {
  for (let i = 0; i < tentativas; i++) {
    try {
      const r = await fetch(url, { headers: { accept: "application/json" } });
      if (r.ok) return await r.json();
      if (![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`HTTP ${r.status}`);
    } catch (e) { if (i === tentativas - 1) throw e; }
    await new Promise((ok) => setTimeout(ok, 1500 * 2 ** i));
  }
  throw new Error(`sem resposta: ${url}`);
}

// Série [periodo, valor] ordenada, sem lacunas preenchidas
const serieDe = (obj) => Object.entries(obj ?? {}).map(([p, v]) => [p, num(v)]).sort((a, b) => a[0].localeCompare(b[0]));
const ultimo = (serie) => [...serie].reverse().find(([, v]) => v != null) ?? [null, null];

// IBGE Cidades: indicadores prontos, Penedo + Alagoas
async function cidades(ids) {
  const d = await json(`https://servicodados.ibge.gov.br/api/v1/pesquisas/indicadores/${ids.join("|")}/resultados/${IBGE6}|${UF}`);
  const out = {};
  for (const ind of d) {
    const loc = Object.fromEntries(ind.res.map((r) => [r.localidade, serieDe(r.res)]));
    out[ind.id] = { penedo: loc[IBGE6] ?? [], al: loc[UF] ?? [] };
  }
  return out;
}

// IBGE agregados v3
async function agregado(tabela, variavel, periodos = -6) {
  const d = await json(`https://servicodados.ibge.gov.br/api/v3/agregados/${tabela}/periodos/${periodos}/variaveis/${variavel}?localidades=N6[${IBGE7}]`);
  return serieDe(d?.[0]?.resultados?.[0]?.series?.[0]?.serie);
}

const F = {
  estimativas: "ibge-estimativas", censo: "ibge-censo", pib: "ibge-pib", cidades: "ibge-cidades",
  cempre: "ibge-cempre", siconfi: "siconfi", inep: "inep", sus: "datasus-sim", cnes: "datasus-cnes",
  dengue: "infodengue", malha: "ibge-malhas",
};

function indicador(base, serie, al) {
  const [periodo, valor] = ultimo(serie);
  const ind = { ...base, valor, periodo, serie: serie.filter(([, v]) => v != null).slice(-12), coletado_em: agora };
  if (al?.length) {
    // compara só no mesmo período: o mais recente que Penedo e Alagoas têm
    const mapaAl = new Map(al.filter(([, v]) => v != null));
    const comum = [...serie].reverse().find(([p, v]) => v != null && mapaAl.has(p));
    if (comum) ind.comparador = { nome: "Alagoas", periodo: comum[0], valor: mapaAl.get(comum[0]), valor_penedo: comum[1] };
  }
  return ind;
}

const coletas = [];
async function etapa(nome, fn) {
  try { const r = await fn(); coletas.push({ etapa: nome, status: "ok" }); return r; }
  catch (e) { coletas.push({ etapa: nome, status: "falha", erro: String(e).slice(0, 200) }); return null; }
}

const anterior = await readFile(SAIDA, "utf8").then(JSON.parse).catch(() => null);

const c = await etapa("IBGE Cidades", () => cidades([29167, 47001, 143558, 60036, 28141, 78187, 78192, 60045, 30279]));
const pop = await etapa("IBGE Estimativas", () => agregado(6579, 9324, -6));
const censo = await etapa("IBGE Censo 2022", async () => {
  const d = await json(`https://apisidra.ibge.gov.br/values/t/4709/n6/${IBGE7}/v/93/p/all?formato=json`);
  return d.slice(1).map((l) => [l.D3C, num(l.V)]); // [0] é cabeçalho
});
const pib = await etapa("IBGE PIB dos Municípios", () => agregado(5938, 37, -8));
const dengue = await etapa("InfoDengue", async () => {
  const ano = hoje.getUTCFullYear();
  const d = await json(`https://info.dengue.mat.br/api/alertcity?geocode=${IBGE7}&disease=dengue&format=json&ew_start=1&ew_end=53&ey_start=${ano}&ey_end=${ano}`);
  return d.sort((a, b) => a.SE - b.SE);
});
const cnes = await etapa("DataSUS CNES", async () => {
  let total = 0;
  for (let p = 0; p < 50; p++) {
    const d = await json(`https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio=${IBGE6}&limit=20&offset=${p * 20}`);
    const itens = d.estabelecimentos ?? [];
    total += itens.length;
    if (itens.length < 20) break;
  }
  if (!total) throw new Error("nenhum estabelecimento retornado");
  return total;
});
const malha = await etapa("IBGE Malhas", async () => {
  const g = await json(`https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${IBGE7}?formato=application/vnd.geo+json&qualidade=maxima`);
  const geo = g.features?.[0]?.geometry ?? g;
  const arred = (x) => (Array.isArray(x[0]) ? x.map(arred) : [Number(x[0].toFixed(4)), Number(x[1].toFixed(4))]);
  return { type: geo.type, coordinates: arred(geo.coordinates) };
});

const inds = [];
const velho = (id) => anterior?.indicadores?.find((i) => i.id === id);
function add(id, gerar) {
  let i = null;
  try { i = gerar(); } catch { i = null; }
  if (i && i.valor != null) { inds.push(i); return; }
  const v = velho(id);
  if (v) inds.push({ ...v, aviso: `A coleta de ${agora.slice(0, 10)} falhou nesta fonte; mostrando o dado coletado em ${v.coletado_em.slice(0, 10)}.` });
}

// Pessoas e território
// Quebra de série: as estimativas até 2021 partiam do Censo 2010; as de 2024 em diante, do Censo 2022.
// A série mostrada começa depois da quebra, para não sugerir uma queda que é só mudança de base.
add("pop_estimada", () => indicador({ id: "pop_estimada", area: "pessoas", nome: "População estimada", unidade: "pessoas", formato: "int", selo: "oficial", fonte: F.estimativas,
  o_que_mede: "Estimativa anual de moradores publicada pelo IBGE (referência: 1º de julho).",
  ressalva: "Quebra de série: as estimativas até 2021 partiam do Censo 2010 (64.005 em 2021) e as de 2024 em diante foram refeitas a partir do Censo 2022. Os dois trechos não são comparáveis, por isso a curva começa em 2024." },
  (pop ?? []).filter(([p]) => Number(p) >= 2024)));
add("pop_censo", () => indicador({ id: "pop_censo", area: "pessoas", nome: "População no Censo", unidade: "pessoas", formato: "int", selo: "oficial", fonte: F.censo,
  o_que_mede: "Moradores contados pelo Censo Demográfico." }, censo));
add("area", () => indicador({ id: "area", area: "pessoas", nome: "Área territorial", unidade: "km²", formato: "dec1", selo: "oficial", fonte: F.cidades,
  o_que_mede: "Área oficial do município." }, c[29167].penedo));
add("densidade", () => {
  const [pp, pv] = ultimo(pop); const [pa, av] = ultimo(c[29167].penedo);
  return { id: "densidade", area: "pessoas", nome: "Densidade demográfica", unidade: "hab/km²", formato: "dec1", selo: "calculo", fonte: F.estimativas,
    valor: Math.round((pv / av) * 10) / 10, periodo: pp, serie: [], coletado_em: agora,
    o_que_mede: "Moradores por km².",
    conta: `População estimada ${pp} (${pv.toLocaleString("pt-BR")}) ÷ área territorial ${pa} (${av.toLocaleString("pt-BR")} km²).`,
    ressalva: "O IBGE só publica densidade oficial com o Censo; esta é uma conta sobre os dois dados oficiais." };
});

// Economia
add("pib", () => indicador({ id: "pib", area: "economia", nome: "PIB do município", unidade: "R$", formato: "brl", selo: "oficial", fonte: F.pib,
  o_que_mede: "Soma de tudo o que foi produzido no município no ano, a preços correntes.",
  ressalva: "Valores correntes, sem correção pela inflação." }, (pib ?? []).map(([p, v]) => [p, v == null ? null : v * 1000])));
add("pib_pc", () => indicador({ id: "pib_pc", area: "economia", nome: "PIB per capita", unidade: "R$", formato: "brl", selo: "oficial", fonte: F.cidades,
  o_que_mede: "PIB dividido pela população, conforme publicado pelo IBGE.", maior_e_melhor: true,
  ressalva: "Valores correntes, sem correção pela inflação." }, c[47001].penedo, c[47001].al));
add("salario", () => indicador({ id: "salario", area: "economia", nome: "Salário médio do emprego formal", unidade: "salários mínimos", formato: "dec1", selo: "oficial", fonte: F.cempre,
  o_que_mede: "Salário médio mensal dos trabalhadores formais, em salários mínimos.", maior_e_melhor: true }, c[143558].penedo, c[143558].al));
add("pop_ocupada", () => indicador({ id: "pop_ocupada", area: "economia", nome: "População ocupada", unidade: "%", formato: "dec1", selo: "oficial", fonte: F.cempre,
  o_que_mede: "Pessoal ocupado formal em relação à população total.", maior_e_melhor: true }, c[60036].penedo, c[60036].al));

// Finanças municipais
add("receitas", () => indicador({ id: "receitas", area: "financas", nome: "Receitas orçamentárias realizadas", unidade: "R$", formato: "brl", selo: "oficial", fonte: F.siconfi,
  o_que_mede: "Receita bruta arrecadada pela prefeitura no ano.",
  ressalva: "Não inclui receitas intraorçamentárias. Valores correntes, sem correção pela inflação." }, c[28141].penedo));

// Educação
add("ideb_ai", () => indicador({ id: "ideb_ai", area: "educacao", nome: "IDEB · anos iniciais (rede pública)", unidade: "nota", formato: "dec1", selo: "oficial", fonte: F.inep,
  o_que_mede: "Índice de Desenvolvimento da Educação Básica do 1º ao 5º ano, escala de 0 a 10.", maior_e_melhor: true }, c[78187].penedo, c[78187].al));
add("ideb_af", () => indicador({ id: "ideb_af", area: "educacao", nome: "IDEB · anos finais (rede pública)", unidade: "nota", formato: "dec1", selo: "oficial", fonte: F.inep,
  o_que_mede: "Índice de Desenvolvimento da Educação Básica do 6º ao 9º ano, escala de 0 a 10.", maior_e_melhor: true }, c[78192].penedo, c[78192].al));
add("escolarizacao", () => indicador({ id: "escolarizacao", area: "educacao", nome: "Escolarização de 6 a 14 anos", unidade: "%", formato: "dec1", selo: "oficial", fonte: F.censo,
  o_que_mede: "Crianças de 6 a 14 anos que frequentam a escola.", maior_e_melhor: true }, c[60045].penedo, c[60045].al));

// Saúde
add("mort_infantil", () => indicador({ id: "mort_infantil", area: "saude", nome: "Mortalidade infantil", unidade: "por mil nascidos vivos", formato: "dec1", selo: "oficial", fonte: F.sus,
  o_que_mede: "Óbitos de menores de 1 ano para cada mil nascidos vivos.", maior_e_melhor: false,
  ressalva: "Em municípios pequenos a taxa oscila muito de um ano para o outro; os anos mais recentes do SIM/SINASC podem ser revisados." }, c[30279].penedo, c[30279].al));
add("cnes", () => cnes == null ? null : ({ id: "cnes", area: "saude", nome: "Estabelecimentos de saúde", unidade: "estabelecimentos", formato: "int", selo: "oficial", fonte: F.cnes,
  valor: cnes, periodo: `posição em ${agora.slice(8, 10)}/${agora.slice(5, 7)}/${agora.slice(0, 4)}`, serie: [], coletado_em: agora,
  o_que_mede: "Estabelecimentos cadastrados no CNES com endereço em Penedo (públicos e privados)." }));
add("dengue", () => {
  const ult = dengue.at(-1); const se = String(ult.SE);
  return { id: "dengue", area: "saude", nome: "Dengue · casos notificados no ano", unidade: "casos", formato: "int", selo: "terceiros", fonte: F.dengue,
    // soma explícita das semanas do ano (notif_accum_year depende da janela pedida na consulta)
    valor: dengue.reduce((t, d) => t + (d.casos ?? 0), 0), periodo: `até a semana ${se.slice(4)}/${se.slice(0, 4)}`, coletado_em: agora,
    serie: dengue.slice(-16).map((d) => [`SE ${String(d.SE).slice(4)}`, d.casos]),
    nivel: ult.nivel, o_que_mede: "Notificações de dengue acumuladas no ano, compiladas pelo InfoDengue a partir do SINAN.",
    ressalva: "A última semana ainda recebe notificações atrasadas; o número tende a subir." };
});

// ---------- Contas que traduzem o número (cálculo sobre dado oficial) ----------
const achar = (id) => inds.find((i) => i.id === id);
const popAno = (ano) => (pop ?? []).find(([p]) => p === String(ano))?.[1] ?? null;
const br = (v, d = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
function extra(id, e) { const i = achar(id); if (i && e) (i.extras ??= []).push(e); }
{
  const r = achar("receitas"); const p = r && popAno(r.periodo);
  if (r && p) extra("receitas", { texto: `Cerca de R$ ${br(Math.round(r.valor / p))} por morador`, conta: `Receitas de ${r.periodo} (R$ ${br(r.valor, 2)}) ÷ população estimada de ${r.periodo} (${br(p)} pessoas).` });
}
{
  const c2 = achar("cnes"); const [pp, pv] = ultimo(pop ?? []);
  if (c2 && pv) extra("cnes", { texto: `Cerca de ${br(c2.valor / pv * 1000, 1)} para cada mil moradores`, conta: `${c2.valor} estabelecimentos ÷ população estimada de ${pp} (${br(pv)}) × 1.000.` });
}
{
  // salário mínimo nacional vigente no ano (R$ 1.412 em 2024; R$ 1.518 em 2025)
  const SM = { "2024": 1412, "2025": 1518 };
  const sal = achar("salario");
  if (sal && SM[sal.periodo]) extra("salario", { texto: `Cerca de R$ ${br(Math.round(sal.valor * SM[sal.periodo] / 10) * 10)} por mês`, conta: `${br(sal.valor, 1)} × salário mínimo de ${sal.periodo} (R$ ${br(SM[sal.periodo])}). Como o IBGE arredonda para uma casa decimal, o valor em reais é aproximado.` });
}

const saida = {
  municipio: { nome: "Penedo", uf: "AL", ibge7: IBGE7 },
  coletado_em: agora,
  coletas,
  malha: malha ?? anterior?.malha ?? null,
  indicadores: inds,
};
await mkdir(new URL("../src/data/", import.meta.url), { recursive: true });
await writeFile(SAIDA, JSON.stringify(saida, null, 1));

// resumo compacto (não reler o JSON inteiro)
console.log(`coletado em ${agora}`);
for (const e of coletas) console.log(`${e.status === "ok" ? "ok   " : "FALHA"} ${e.etapa}${e.erro ? " · " + e.erro : ""}`);
for (const i of inds) console.log(`${i.id.padEnd(14)} ${String(i.valor).padStart(14)}  ${i.periodo}${i.comparador ? `  (AL ${i.comparador.valor})` : ""}${i.aviso ? "  [AVISO]" : ""}`);
