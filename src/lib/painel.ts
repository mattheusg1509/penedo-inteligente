// Painel de dados de Penedo: tipos, carregamento (o JSON fica num pedaço separado do site) e as contas
// de leitura. Toda regra de comparação mora aqui, para o cartão, a ficha e a lista dizerem a mesma coisa.
import { useEffect, useState } from "react";

export type AssuntoId = "saude" | "educacao" | "assistencia" | "economia" | "saneamento" | "populacao";
export type Sev = "alerta" | "atencao" | "forte" | "melhora" | "piora";

export interface Indicador {
  id: string; assunto: AssuntoId; grupo: string; nome: string; curto?: string; mede?: string; un: string; casas: number;
  melhor: -1 | 0 | 1; tipo: string; selo: string; fontes: string[]; conta?: string; ressalva?: string; soma: boolean;
  periodos: string[]; ref: string | null; prelim: string[]; incompletos: string[];
  pen: (number | null)[]; al: (number | null)[]; br: (number | null)[]; rs: (number | null)[];
  mun?: (number | null)[]; viz?: (number | null)[];
}
export interface Leitura { id: string; regra: "comparacao" | "tendencia"; sev: Sev; i: string; p: string; p0?: string; d: number; pen: number; ref: number; }
export interface Fonte { nome: string; orgao: string; link: string; coletado_em: string | null; defasagem?: string; }
export interface Painel {
  gerado_em: string; observatorio_em: string; municipio: { id: string; nome: string; rs: string };
  municipios: string[]; penedo_idx: number; vizinhos: string[]; limiares: Record<string, string>;
  fontes: Record<string, Fonte>; indicadores: Indicador[]; leituras: Leitura[];
}

// nomes de cartão em português do dia a dia (o nome técnico completo fica na ficha)
const CURTOS: Record<string, string> = {
  "econ.pib": "PIB: tudo o que a economia de Penedo produz",
  "econ.pib_per_capita": "PIB por morador",
  "econ.pct_vab_agropecuaria": "Peso da agropecuária na economia",
  "econ.pct_vab_adm_publica": "Peso do setor público na economia",
  "ibgecid.pop_ocupada_pct": "Moradores com emprego formal",
  "ibgecid.salario_medio_sm": "Salário médio do emprego formal",
  "siops.receita_lc141": "Impostos e transferências da prefeitura (base da saúde)",
  "sim.tmi_3a": "Mortalidade infantil (média de 3 anos)",
  "sinasc.pct_prenatal_7mais": "Bebês cujas mães fizeram 7 ou mais consultas de pré-natal",
  "cnes.cobertura_potencial_esf": "Cobertura das equipes de Saúde da Família",
  "sisab.hipertensao": "Hipertensos acompanhados no posto de saúde",
  "sisab.diabetes": "Diabéticos acompanhados no posto de saúde",
  "sisab.prenatal": "Gestantes com 6 consultas de pré-natal, a 1ª cedo",
  "sisab.citopatologico": "Mulheres com exame preventivo em dia",
  "cnes.vinculos_medicos_sus_por_mil_hab": "Médicos no SUS por mil moradores",
  "cnes.leitos_sus_por_mil": "Leitos SUS por mil moradores",
  "siops.pc_desp": "Gasto com saúde por morador",
  "vac.cob_polio": "Vacina contra a pólio (cobertura)",
  "mds.pct_cad": "Moradores no Cadastro Único",
  "mds.cad_familias": "Famílias no Cadastro Único",
  "mds.pbf_familias": "Famílias no Bolsa Família",
  "mds.pct_pobreza": "Moradores em pobreza (Cadastro Único)",
  "mds.pbf_valor_ano": "Bolsa Família pago no ano",
  "mds.pct_pbf_cad": "Famílias do Cadastro Único que recebem Bolsa Família",
  "pop.total": "Moradores de Penedo",
  "pop.pct_60_mais": "Idosos (60 anos ou mais)",
  "pop.pct_menor_15": "Crianças e adolescentes (até 14 anos)",
  "pop.indice_envelhecimento": "Idosos para cada 100 crianças",
  "san.pct_esgoto_adequado": "Moradores com esgoto adequado",
  "san.pct_esgoto_rede": "Moradores ligados à rede de esgoto",
  "san.pct_agua_rede_geral": "Moradores com água da rede geral",
  "san.pct_agua_canalizada_dentro": "Moradores com água encanada dentro de casa",
  "san.pct_lixo_coletado": "Moradores com coleta de lixo",
  "san.pct_sem_banheiro": "Moradores sem banheiro",
  "ibgecid.internacoes_diarreia": "Internações por diarreia",
  "ibgecid.escolarizacao_6_14": "Crianças de 6 a 14 anos na escola",
  "educ.taxa_alfabetizacao_15_mais": "Alfabetização (15 anos ou mais)",
  "ideb.ai": "IDEB anos iniciais (1º ao 5º ano)",
  "ideb.af": "IDEB anos finais (6º ao 9º ano)",
  "ideb.em": "IDEB ensino médio (rede estadual)",
  "sinan.tx_violencia": "Violência notificada por 100 mil moradores",
};

// ---------- carregamento (uma vez por visita) ----------
let cache: Painel | null = null;
let promessa: Promise<Painel> | null = null;
export function carregarPainel() {
  if (cache) return Promise.resolve(cache);
  promessa ??= import("../data/painel.json").then(m => {
    const p = m.default as unknown as Painel;
    // duplicados do observatório (a mesma medida por dois caminhos): fica a versão com Alagoas e Brasil
    const fora = new Set(["ibgecid.mortalidade_infantil", "ibgecid.pib_per_capita", "sih.int_local_residentes"]);
    p.indicadores = p.indicadores.filter(i => !fora.has(i.id));
    p.leituras = p.leituras.filter(l => !fora.has(l.i));
    for (const i of p.indicadores) if (CURTOS[i.id]) i.curto = CURTOS[i.id];
    cache = p; return p;
  });
  return promessa;
}
export function usePainel() {
  const [p, setP] = useState<Painel | null>(cache);
  const [erro, setErro] = useState(false);
  useEffect(() => { if (!p) carregarPainel().then(setP, () => setErro(true)); }, [p]);
  return { p, erro };
}
export const indice = (p: Painel) => Object.fromEntries(p.indicadores.map(i => [i.id, i])) as Record<string, Indicador>;

// ---------- formatos ----------
const nf = (c: number) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function reaisCurto(v: number) {
  const a = Math.abs(v);
  if (a >= 1e9) return { v: "R$ " + nf(2).format(v / 1e9), u: v / 1e9 >= 2 ? "bilhões" : "bilhão" };
  if (a >= 1e6) return { v: "R$ " + nf(1).format(v / 1e6), u: v / 1e6 >= 2 ? "milhões" : "milhão" };
  return { v: "R$ " + nf(a < 100 ? 2 : 0).format(v), u: "" };
}
/** Valor pronto para a tela, separado do rótulo da unidade: { v: "28,7%", u: "" } ou { v: "10,4", u: "por 1.000 nascidos vivos" }. */
export function valorTela(i: Pick<Indicador, "un" | "casas">, v: number | null | undefined): { v: string; u: string } {
  if (v == null || !isFinite(v)) return { v: "—", u: "" };
  if (i.un === "%") return { v: nf(Math.min(i.casas, 1)).format(v) + "%", u: "" };
  if (i.un === "R$") return reaisCurto(v);
  if (i.un === "R$ mil") return reaisCurto(v * 1000);
  if (i.un.startsWith("R$ ")) { const r = reaisCurto(v); return { v: r.v + (r.u ? " " + r.u : ""), u: i.un.slice(3) }; }
  const casas = Math.abs(v) >= 1000 ? 0 : i.casas;
  return { v: nf(casas).format(v), u: i.un };
}
export const valorTexto = (i: Pick<Indicador, "un" | "casas">, v: number | null | undefined) => {
  const t = valorTela(i, v); return t.u ? `${t.v} ${t.u}` : t.v;
};
/** "2026-10" → "out/2026" · "2024-Q1" → "1º quadrimestre de 2024" · "2025" → "2025" */
export function periodoTela(p: string | null | undefined, longo = false): string {
  if (!p) return "—";
  let m = /^(\d{4})-(\d{2})$/.exec(p);
  if (m) return `${MESES[Number(m[2]) - 1]}/${m[1]}`;
  m = /^(\d{4})-Q(\d)$/.exec(p);
  if (m) return longo ? `${m[2]}º quadrimestre de ${m[1]}` : `${m[2]}º quadr. ${m[1]}`;
  return p;
}
export const pct = (v: number, c = 0) => nf(c).format(Math.abs(v)) + "%";

// ---------- leitura do número ----------
export const idxRef = (i: Indicador) => (i.ref ? i.periodos.indexOf(i.ref) : -1);
export const valorRef = (i: Indicador) => { const k = idxRef(i); return k >= 0 ? i.pen[k] : null; };
export const provisorio = (i: Indicador) => !!i.ref && i.prelim.includes(i.ref);

/** Série para gráfico: só períodos completos até a referência (ano em curso fica de fora). */
export function serie(i: Indicador, de: "pen" | "al" | "br" | "rs" = "pen") {
  const k = idxRef(i), out: { p: string; v: number }[] = [];
  i.periodos.forEach((p, j) => { const v = i[de][j]; if (v != null && j <= k && !i.incompletos.includes(p)) out.push({ p, v }); });
  return out;
}

export type Tom = "bom" | "ruim" | "neutro";
/** Penedo contra Alagoas no mesmo período (só para taxas: contagem não se compara com o estado). */
export function contraAlagoas(i: Indicador) {
  const k = idxRef(i);
  if (i.soma || k < 0) return null;
  const p = i.pen[k], a = i.al[k];
  if (p == null || a == null || a === 0) return null;
  const d = (p - a) / Math.abs(a) * 100;
  // cobertura vacinal: acima da meta de 95% nos dois lados, a diferença não é piora nem melhora
  const igual = Math.abs(d) < 5 || (i.un === "%" && Math.abs(p - a) < 0.5) || (i.id.startsWith("vac.cob_") && p >= 95 && a >= 95);
  const tom: Tom = igual || !i.melhor ? "neutro" : d * i.melhor > 0 ? "bom" : "ruim";
  const quanto = i.un === "%" ? `${nf(1).format(Math.abs(p - a))} ponto${Math.abs(p - a) >= 2 ? "s" : ""}` : pct(d);
  const texto = igual ? "no mesmo nível de Alagoas" : `${quanto} ${d > 0 ? "acima" : "abaixo"} de Alagoas`;
  const juizo = igual ? "igual à média do estado" : !i.melhor ? "" : tom === "bom" ? "melhor que a média do estado" : "pior que a média do estado";
  return { d, tom, igual, texto, juizo, al: a, seta: igual ? "=" : d > 0 ? "▲" : "▼" };
}
/** Variação contra o período anterior completo (para contagens). */
export function contraAnterior(i: Indicador) {
  const k = idxRef(i);
  if (k < 1) return null;
  let j = k - 1; while (j >= 0 && (i.pen[j] == null || i.incompletos.includes(i.periodos[j]))) j--;
  const p = i.pen[k], a = j >= 0 ? i.pen[j] : null;
  if (p == null || a == null || a === 0) return null;
  const d = (p - a) / Math.abs(a) * 100;
  const igual = Math.abs(d) < 1;
  const tom: Tom = igual || !i.melhor ? "neutro" : d * i.melhor > 0 ? "bom" : "ruim";
  return { d, tom, igual, texto: igual ? `igual a ${periodoTela(i.periodos[j])}` : `${pct(d)} ${d > 0 ? "a mais" : "a menos"} que em ${periodoTela(i.periodos[j])}`, seta: igual ? "=" : d > 0 ? "▲" : "▼" };
}
/** Posição entre os municípios de Alagoas que têm o dado. */
export function posicao(p: Painel, i: Indicador) {
  if (!i.mun) return null;
  const meu = i.mun[p.penedo_idx]; if (meu == null) return null;
  const vs = i.mun.filter((v): v is number => v != null);
  const acima = vs.filter(v => v > meu).length, abaixo = vs.filter(v => v < meu).length;
  const n = vs.length;
  if (i.melhor) { const pos = (i.melhor === 1 ? acima : abaixo) + 1; return { pos, n, texto: `${pos}º lugar entre ${n} municípios de AL`, nota: "o 1º lugar é o melhor resultado" }; }
  return { pos: acima + 1, n, texto: `${acima + 1}º maior valor entre ${n} municípios de AL`, nota: "" };
}

export const fonteCurta = (p: Painel, id: string) => {
  const f = p.fontes[id]; if (!f) return id;
  return f.nome.split(/ — | \(/)[0].replace("Fundo Nacional de Saúde", "FNS").replace("Portal da Transparência", "CGU");
};
export const fontesTexto = (p: Painel, i: Indicador) => [...new Set(i.fontes.map(f => fonteCurta(p, f)))].join(" + ");

export const SEV: Record<Sev, { rot: string; tom: Tom; icone: string }> = {
  alerta: { rot: "Alerta", tom: "ruim", icone: "alerta" },
  atencao: { rot: "Atenção", tom: "ruim", icone: "alerta" },
  piora: { rot: "Piorou", tom: "ruim", icone: "desce" },
  forte: { rot: "Ponto forte", tom: "bom", icone: "ok" },
  melhora: { rot: "Melhorou", tom: "bom", icone: "sobe" },
};
/** Frase da leitura em português simples. */
export function fraseLeitura(i: Indicador, l: Leitura) {
  const v = (x: number) => valorTexto(i, x);
  if (l.regra === "comparacao") return `Penedo: ${v(l.pen)} · Alagoas: ${v(l.ref)} · ${periodoTela(l.p)}`;
  return `Passou de ${v(l.ref)} (${periodoTela(l.p0)}) para ${v(l.pen)} (${periodoTela(l.p)})`;
}
export function tituloLeitura(i: Indicador, l: Leitura) {
  const nome = i.curto || i.nome;
  if (l.regra === "tendencia") return nome;
  const igualSentido = (l.d > 0) === (i.melhor === 1);
  return `${nome}: ${igualSentido ? "melhor" : "pior"} que a média de Alagoas`;
}

const PESO: Record<Sev, number> = { alerta: 0, atencao: 1, piora: 2, forte: 0, melhora: 1 };
/** Ordem de leitura: gravidade primeiro; com `misturar`, alterna os assuntos para a lista não virar só um tema. */
export function ordenar(p: Painel, ls: Leitura[], misturar = false) {
  const ix = indice(p);
  const base = [...ls].sort((a, b) => PESO[a.sev] - PESO[b.sev] || Math.abs(b.d) - Math.abs(a.d));
  if (!misturar) return base;
  const filas = new Map<string, Leitura[]>();
  for (const l of base) { const k = ix[l.i]?.assunto ?? ""; if (!filas.has(k)) filas.set(k, []); filas.get(k)!.push(l); }
  const out: Leitura[] = [];
  while (out.length < base.length) for (const f of filas.values()) { const x = f.shift(); if (x) out.push(x); }
  return out;
}
