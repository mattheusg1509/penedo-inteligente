// Monta src/data/painel.json: os números de Penedo em saúde, educação, assistência social, trabalho e renda,
// saneamento e população, cada um com a série no tempo, Alagoas, Brasil, a 6ª Região de Saúde e a posição
// entre os 102 municípios de Alagoas.
//
// De onde vem:
//   1. Observatório Planejare Dados (planejareconsultoria.com.br/dados): 17 fontes oficiais (DATASUS, MDS, FNS,
//      SIOPS, ANS, InfoDengue, IBGE…) já coletadas e conferidas por regra (contrato em observatorio/CONTRATO.md).
//   2. IBGE Cidades, direto da API: Censo Escolar (INEP) e IDEB, para os 102 municípios.
//
// Regras (as mesmas do observatório): ausente é "—", nunca zero; ano em curso não entra em comparação; taxa de
// município pequeno com denominador baixo não é publicada; toda leitura (alerta, ponto forte) sai de regra escrita.
//
// Uso: node scripts/montar-painel.mjs            (busca no site)
//      OBS_DIR=caminho/para/public/dados/data node scripts/montar-painel.mjs   (usa uma cópia local)
import { readFile, writeFile } from "node:fs/promises";

const PENEDO = "2706703", RS = "RS6";
const OBS_URL = "https://planejareconsultoria.com.br/dados/data";
const OBS_DIR = process.env.OBS_DIR;

async function obs(arquivo) {
  if (OBS_DIR) return JSON.parse(await readFile(`${OBS_DIR}/${arquivo}`, "utf8"));
  const r = await fetch(`${OBS_URL}/${arquivo}`);
  if (!r.ok) throw new Error(`${arquivo}: HTTP ${r.status}`);
  return r.json();
}
async function json(url, tentativas = 3) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(url, { headers: { accept: "application/json" } }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
    catch (e) { if (i >= tentativas) throw e; await new Promise(s => setTimeout(s, 1500 * i)); }
  }
}
const arred = (v, casas = 2) => v == null || !isFinite(v) ? null : Number(v.toFixed(Math.min(4, Math.max(0, casas) + 2)));

// ---------- 1. Observatório ----------
const base = await obs("base.json");
const AREAS_OBS = ["agua_canal", "ambulatorial", "aps", "determinantes", "economia_rural", "epidemiologia", "financiamento", "internacoes",
  "materno_infantil", "mortalidade", "rede", "saude_mental", "saude_suplementar", "social", "territorio", "urgencia", "vacinacao"];
const mun = {};
for (const a of AREAS_OBS) mun[a] = await obs(`mun/${a}.json`);
const ordem = mun.aps.ordem; // 102 municípios, mesma ordem em todos os arquivos
const iPen = ordem.indexOf(PENEDO);
if (iPen < 0) throw new Error("Penedo não está na base do observatório");
const vizinhos = base.territorios[RS].municipios;

// área do observatório -> assunto do painel
const ASSUNTO = {
  territorio: "populacao", determinantes: "saneamento", agua_canal: "saneamento", economia_rural: "economia",
  rede: "saude", aps: "saude", materno_infantil: "saude", vacinacao: "saude", mortalidade: "saude", internacoes: "saude",
  ambulatorial: "saude", saude_mental: "saude", urgencia: "saude", epidemiologia: "saude", financiamento: "saude", saude_suplementar: "saude",
};
function assuntoDe(id, area) {
  if (area !== "social") return [ASSUNTO[area], area];
  if (id.startsWith("mds.") || id === "ibgecid.idhm" || id === "ibgecid.pct_renda_ate_meio_sm") return ["assistencia", "social"];
  if (id.startsWith("educ.") || id === "ibgecid.escolarizacao_6_14") return ["educacao", "alfabetizacao"];
  return ["economia", "trabalho"]; // salário médio e pessoal ocupado
}
// linhas de apoio (numerador/denominador, população-alvo) ficam fora do catálogo: aparecem dentro da conta
const apoio = id => /_(num|den)$/.test(id) || id.startsWith("vac.alvo_") || id.startsWith("vac.vacinados_");

const indicadores = [];
for (const a of AREAS_OBS) {
  for (const [id, series] of Object.entries(mun[a].v)) {
    const m = base.indicadores[id]; if (!m || apoio(id)) continue;
    const pen = series[iPen]; if (!pen || pen.every(v => v == null)) continue;
    const [assunto, grupo] = assuntoDe(id, m.area);
    const iRef = m.periodos.indexOf(m.ref);
    const comparavel = !m.soma; // contagem (soma de municípios) não se compara com o estado
    const ref = iRef >= 0 && pen[iRef] != null ? m.ref : null;
    const rec = {
      id, assunto, grupo, nome: m.nome, curto: m.curto, mede: m.mede, un: m.un, casas: m.casas, melhor: m.melhor,
      tipo: m.tipo, selo: m.selo, fontes: m.fontes, conta: m.conta, ressalva: m.ressalva, soma: !!m.soma,
      periodos: m.periodos, ref, prelim: m.prelim || [], incompletos: m.incompletos || [],
      pen: pen.map(v => arred(v, m.casas)),
      al: (base.v[id]?.AL || []).map(v => arred(v, m.casas)),
      br: (base.v[id]?.BR || []).map(v => arred(v, m.casas)),
      rs: (base.v[id]?.[RS] || []).map(v => arred(v, m.casas)),
    };
    if (iRef >= 0) {
      const todos = series.map(s => s?.[iRef] ?? null);
      if (comparavel) rec.mun = todos.map(v => arred(v, m.casas));
      rec.viz = vizinhos.map(c => arred(series[ordem.indexOf(c)]?.[iRef] ?? null, m.casas));
    }
    indicadores.push(rec);
  }
}

// ---------- 2. Educação: IBGE Cidades (Censo Escolar / INEP e IDEB) ----------
const ibge6 = c => c.slice(0, 6);
const locs = [...ordem.map(ibge6), "27"].join("|");
const EDU = [
  // id, pesquisa, indicador IBGE, nome, unidade, melhor, grupo, o que mede
  ["ideb.ai", 40, 78187, "IDEB dos anos iniciais (1º ao 5º ano), rede pública", "nota de 0 a 10", 1, "aprendizagem", "Nota que junta o aprendizado (Prova Saeb de português e matemática) e a aprovação dos alunos do 1º ao 5º ano das escolas públicas."],
  ["ideb.af", 40, 78192, "IDEB dos anos finais (6º ao 9º ano), rede pública", "nota de 0 a 10", 1, "aprendizagem", "Nota que junta o aprendizado e a aprovação dos alunos do 6º ao 9º ano das escolas públicas."],
  ["ideb.em", 40, 78199, "IDEB do ensino médio, rede estadual", "nota de 0 a 10", 1, "aprendizagem", "Nota que junta o aprendizado e a aprovação dos alunos do ensino médio das escolas estaduais."],
  ["ideb.ai_mun", 40, 78188, "IDEB dos anos iniciais, rede municipal", "nota de 0 a 10", 1, "aprendizagem", "A mesma nota dos anos iniciais, só das escolas da prefeitura."],
  ["ideb.af_mun", 40, 78193, "IDEB dos anos finais, rede municipal", "nota de 0 a 10", 1, "aprendizagem", "A mesma nota dos anos finais, só das escolas da prefeitura."],
  ["escolar.mat_creche", 13, 77882, "Matrículas em creche", "matrículas", 0, "matriculas", "Crianças matriculadas em creche (0 a 3 anos), em todas as redes."],
  ["escolar.mat_pre", 13, 5903, "Matrículas na pré-escola", "matrículas", 0, "matriculas", "Crianças matriculadas na pré-escola (4 e 5 anos), em todas as redes."],
  ["escolar.mat_fund", 13, 5908, "Matrículas no ensino fundamental", "matrículas", 0, "matriculas", "Alunos matriculados do 1º ao 9º ano, em todas as redes."],
  ["escolar.mat_medio", 13, 5913, "Matrículas no ensino médio", "matrículas", 0, "matriculas", "Alunos matriculados no ensino médio, em todas as redes."],
  ["escolar.doc_fund", 13, 5929, "Professores do ensino fundamental", "professores", 0, "escolas", "Docentes que dão aula no ensino fundamental (uma pessoa conta uma vez por município)."],
  ["escolar.doc_medio", 13, 5934, "Professores do ensino médio", "professores", 0, "escolas", "Docentes que dão aula no ensino médio."],
  ["escolar.doc_inf", 13, 77887, "Professores da educação infantil", "professores", 0, "escolas", "Docentes de creche e pré-escola."],
  ["escolar.esc_fund", 13, 5950, "Escolas de ensino fundamental", "escolas", 0, "escolas", "Escolas que oferecem ensino fundamental."],
  ["escolar.esc_medio", 13, 5955, "Escolas de ensino médio", "escolas", 0, "escolas", "Escolas que oferecem ensino médio."],
  ["escolar.esc_inf", 13, 77893, "Escolas de educação infantil", "escolas", 0, "escolas", "Escolas que oferecem creche ou pré-escola."],
];
const FONTE_EDU = { id: "ibge_cidades_educ", nome: "Censo Escolar e IDEB (INEP), publicados no IBGE Cidades", orgao: "INEP / Ministério da Educação, via IBGE",
  link: "https://cidades.ibge.gov.br/brasil/al/penedo/panorama", coletado_em: new Date().toISOString() };
const eduBruto = {};
const falhas = [];
for (const p of [13, 40]) {
  const ids = EDU.filter(e => e[1] === p).map(e => e[2]);
  try {
    const res = await json(`https://servicodados.ibge.gov.br/api/v1/pesquisas/${p}/periodos/all/indicadores/${ids.join("|")}/resultados/${locs}`);
    for (const r of res) eduBruto[r.id] = Object.fromEntries(r.res.map(x => [x.localidade, x.res]));
  } catch (e) { falhas.push({ etapa: `IBGE Cidades pesquisa ${p}`, erro: String(e.message || e) }); }
}
const numIBGE = v => (v == null || v === "-" || v === "..." || v === "X" || v === "") ? null : Number(String(v).replace(",", "."));
function serieIBGE(ind, loc, periodos) { const r = eduBruto[ind]?.[loc] || {}; return periodos.map(p => numIBGE(r[p])); }
for (const [id, , ind, nome, un, melhor, grupo, mede] of EDU) {
  if (!eduBruto[ind]) continue;
  const anos = Object.keys(eduBruto[ind]["270670"] || {}).filter(a => Number(a) >= (id.startsWith("ideb") ? 2005 : 2015)).sort();
  const pen = serieIBGE(ind, "270670", anos);
  if (pen.every(v => v == null)) continue;
  let iRef = pen.length - 1; while (iRef >= 0 && pen[iRef] == null) iRef--;
  const ideb = id.startsWith("ideb");
  const rec = { id, assunto: "educacao", grupo, nome, mede, un, casas: ideb ? 1 : 0, melhor, tipo: ideb ? "publicado" : "contagem", selo: "oficial",
    fontes: [FONTE_EDU.id], soma: !ideb, periodos: anos, ref: anos[iRef], prelim: [], incompletos: [],
    ressalva: ideb ? "O IDEB sai a cada dois anos. Escola com poucos alunos na prova não recebe nota, por isso alguns municípios ficam sem valor." : "Censo Escolar do INEP, com data de referência na última quarta-feira de maio de cada ano.",
    pen, al: serieIBGE(ind, "27", anos), br: [], rs: [] };
  const todos = ordem.map(c => numIBGE(eduBruto[ind][ibge6(c)]?.[anos[iRef]]));
  if (ideb) rec.mun = todos;
  rec.viz = vizinhos.map(c => todos[ordem.indexOf(c)]);
  indicadores.push(rec);
}
// conta simples: alunos por professor no ensino fundamental (as duas pontas vêm do mesmo Censo Escolar)
{
  const m = indicadores.find(i => i.id === "escolar.mat_fund"), d = indicadores.find(i => i.id === "escolar.doc_fund");
  if (m && d) {
    const div = (a, b) => a.map((v, k) => v != null && b[k] ? arred(v / b[k], 1) : null);
    const todos = ordem.map(c => { const a = numIBGE(eduBruto[5908][ibge6(c)]?.[m.ref]), b = numIBGE(eduBruto[5929][ibge6(c)]?.[m.ref]); return a != null && b ? arred(a / b, 1) : null; });
    indicadores.push({ id: "escolar.alunos_por_prof", assunto: "educacao", grupo: "escolas", nome: "Alunos por professor no ensino fundamental", un: "alunos por professor",
      mede: "Quantos alunos do fundamental existem para cada professor do fundamental. Número menor costuma significar turmas menores.",
      casas: 1, melhor: 0, tipo: "derivado", selo: "calculo", fontes: [FONTE_EDU.id], conta: "matrículas do fundamental ÷ professores do fundamental",
      ressalva: "O mesmo professor pode dar aula em mais de uma escola; a conta é uma ideia de tamanho, não a média real das turmas.",
      soma: false, periodos: m.periodos, ref: m.ref, prelim: [], incompletos: [], pen: div(m.pen, d.pen), al: div(m.al, d.al), br: [], rs: [],
      mun: todos, viz: vizinhos.map(c => todos[ordem.indexOf(c)]) });
  }
}

// ---------- 3. Contas da prefeitura (coleta própria do projeto: SICONFI) ----------
try {
  const pub = JSON.parse(await readFile(new URL("../src/data/publicos.json", import.meta.url), "utf8"));
  const r = pub.indicadores.find(i => i.id === "receitas");
  if (r) indicadores.push({ id: "siconfi.receitas", assunto: "economia", grupo: "prefeitura", nome: "Receitas realizadas pela prefeitura", un: "R$", casas: 0, melhor: 0,
    mede: r.o_que_mede, tipo: "contagem", selo: "oficial", fontes: ["siconfi_rreo"], soma: true, ressalva: r.ressalva,
    periodos: r.serie.map(s => s[0]), ref: r.periodo, prelim: [], incompletos: [], pen: r.serie.map(s => s[1]), al: [], br: [], rs: [] });
} catch { /* sem a coleta própria, o painel segue sem esse cartão */ }

// ---------- 4. Leituras por regra (os mesmos limiares do observatório) ----------
const leit = await obs("leituras.json");
const L = leit.limiares; // perto 5 · atenção 10 · alerta 20 · tendência 10 em 3 períodos · mínimo 0,5 p.p. em %
const valido = (i, k) => k >= 0 && i.pen[k] != null && !i.incompletos.includes(i.periodos[k]);
const leituras = [];
for (const i of indicadores) {
  if (!i.ref || i.soma || !i.melhor) continue;
  const k = i.periodos.indexOf(i.ref), p = i.pen[k], a = i.al[k];
  if (valido(i, k) && a != null && a !== 0) {
    const bruto = (p - a) / Math.abs(a) * 100, d = bruto * i.melhor; // d > 0 = Penedo melhor
    const pp = Math.abs(p - a);
    if (!(i.un === "%" && pp < L.minimo_pp)) {
      const sev = d <= -L.alerta ? "alerta" : d <= -L.atencao ? "atencao" : d >= L.atencao ? "forte" : null;
      if (sev) leituras.push({ id: `cmp:${i.id}`, regra: "comparacao", sev, i: i.id, p: i.ref, d: arred(bruto, 1), pen: p, ref: a });
    }
  }
  // tendência: valor de referência contra o de 3 períodos antes, os dois completos
  const k0 = k - L.passos_tendencia;
  if (valido(i, k) && valido(i, k0) && i.pen[k0] !== 0) {
    const v = (i.pen[k] - i.pen[k0]) / Math.abs(i.pen[k0]) * 100, d = v * i.melhor;
    if (!(i.un === "%" && Math.abs(i.pen[k] - i.pen[k0]) < L.minimo_pp) && Math.abs(v) >= L.tendencia)
      leituras.push({ id: `tend:${i.id}`, regra: "tendencia", sev: d > 0 ? "melhora" : "piora", i: i.id, p: i.ref, p0: i.periodos[k0], d: arred(v, 1), pen: i.pen[k], ref: i.pen[k0] });
  }
}
leituras.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));

// ---------- 5. Gravar ----------
const usadas = new Set(indicadores.flatMap(i => i.fontes));
const fontes = Object.fromEntries(Object.entries(base.fontes).filter(([k]) => usadas.has(k))
  .map(([k, f]) => [k, { nome: f.nome, orgao: f.orgao, link: f.link, coletado_em: f.coletado_em, defasagem: f.defasagem }]));
fontes[FONTE_EDU.id] = FONTE_EDU;
fontes.siconfi_rreo = { nome: "SICONFI — Relatório Resumido da Execução Orçamentária", orgao: "Secretaria do Tesouro Nacional", link: "https://siconfi.tesouro.gov.br/", coletado_em: null };
const saida = {
  gerado_em: new Date().toISOString(), observatorio_em: base.meta.gerado_em,
  municipio: { id: PENEDO, nome: "Penedo", rs: base.territorios[RS].nome },
  municipios: ordem.map(c => base.territorios[c].nome), penedo_idx: iPen,
  vizinhos: vizinhos.map(c => base.territorios[c].nome),
  limiares: leit.limiares_texto, fontes, indicadores, leituras, falhas,
};
const destino = new URL("../src/data/painel.json", import.meta.url);
await writeFile(destino, JSON.stringify(saida));
const por = {}; for (const i of indicadores) por[i.assunto] = (por[i.assunto] || 0) + 1;
const sev = {}; for (const l of leituras) sev[l.sev] = (sev[l.sev] || 0) + 1;
console.log(`${indicadores.length} indicadores`, por, `· ${leituras.length} leituras`, sev, `· ${Object.keys(fontes).length} fontes`, falhas.length ? falhas : "");
