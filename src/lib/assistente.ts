// Assistente do painel: guarda a conversa, pergunta à função do EVA (IA) e, se ela não estiver disponível,
// responde com uma busca nos próprios números do painel. As duas respostas usam o mesmo formato:
// texto simples, com o código do indicador entre [[colchetes duplos]] logo depois do número citado.
import { useSyncExternalStore } from "react";
import { ASSUNTOS } from "../data/assuntos";
import {
  carregarPainel, contraAlagoas, contraAnterior, indice, Indicador, ordenar, Painel, periodoTela, posicao, provisorio, SEV, valorRef, valorTexto,
} from "./painel";

const FUNCAO = (import.meta.env.VITE_PENEDO_SUPABASE_URL || "https://vqeuamblgjxsfxudakld.supabase.co") + "/functions/v1/penedo-assistente";

export interface Mensagem { de: "voce" | "assistente"; texto: string; ids: string[]; modo?: "ia" | "busca"; escrevendo?: boolean }
interface Estado { aberto: boolean; msgs: Mensagem[]; ocupado: boolean; ia: boolean | null }

let estado: Estado = { aberto: false, msgs: [], ocupado: false, ia: null };
const ouvintes = new Set<() => void>();
const mudar = (m: Partial<Estado>) => { estado = { ...estado, ...m }; ouvintes.forEach(f => f()); };
export const useAssistente = () => useSyncExternalStore(f => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);

export const SUGESTOES = [
  "Quais são os principais alertas de Penedo?",
  "Como está a saúde?",
  "O que vai bem na cidade?",
  "Qual é a nota do IDEB?",
  "Quantas famílias recebem Bolsa Família?",
  "Quantos médicos atendem pelo SUS?",
];

export function abrirAssistente(pergunta?: string) {
  mudar({ aberto: true });
  if (estado.ia === null) fetch(FUNCAO).then(r => r.json()).then(j => mudar({ ia: !!j?.ia }), () => mudar({ ia: false }));
  if (pergunta?.trim()) perguntar(pergunta);
}
export const fecharAssistente = () => mudar({ aberto: false });
export const limparConversa = () => mudar({ msgs: [] });

/** Separa o texto dos códigos citados: "…11,4 [[sim.tmi_3a]]." → texto limpo + ["sim.tmi_3a"]. */
export function separar(texto: string, validos?: Record<string, unknown>) {
  const ids: string[] = [];
  const limpo = texto.replace(/\s*\[\[([^\]\n]{2,80})\]\]/g, (_, id: string) => {
    const k = id.trim();
    if ((!validos || validos[k]) && !ids.includes(k)) ids.push(k);
    return "";
  }).replace(/\s*\[\[[^\]\n]*$/, ""); // código ainda chegando pelo fluxo
  return { texto: limpo, ids };
}

export async function perguntar(pergunta: string) {
  const q = pergunta.trim().slice(0, 500);
  if (!q || estado.ocupado) return;
  const historico = estado.msgs.filter(m => !m.escrevendo).slice(-6).map(m => ({ de: m.de === "voce" ? "voce" : "assistente", texto: m.texto }));
  const base = [...estado.msgs, { de: "voce", texto: q, ids: [] } as Mensagem];
  const por = (m: Mensagem) => mudar({ msgs: [...base, m] });
  mudar({ msgs: base, ocupado: true });
  por({ de: "assistente", texto: "", ids: [], escrevendo: true });
  const p = await carregarPainel().catch(() => null);
  const ix = p ? indice(p) : undefined;

  let respondeu = false;
  if (estado.ia !== false) {
    try {
      const r = await fetch(FUNCAO, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pergunta: q, historico }) });
      if (r.ok && r.body && (r.headers.get("content-type") || "").startsWith("text/plain")) {
        const leitor = r.body.getReader(), dec = new TextDecoder();
        let bruto = "";
        for (;;) {
          const { done, value } = await leitor.read();
          if (done) break;
          bruto += dec.decode(value, { stream: true });
          por({ de: "assistente", ...separar(bruto, ix), modo: "ia", escrevendo: true });
        }
        if (bruto.trim() && !bruto.includes("[[erro]]")) { por({ de: "assistente", ...separar(bruto, ix), modo: "ia" }); respondeu = true; }
      } else if (r.status === 503) mudar({ ia: false });
    } catch { /* sem rede ou função fora do ar: cai na busca local */ }
  }
  if (!respondeu) {
    const local = p ? responderLocal(p, q) : { texto: "Não consegui carregar os números agora. Recarregue a página e tente de novo.", ids: [] };
    por({ de: "assistente", ...local, modo: "busca" });
  }
  mudar({ ocupado: false });
}

// ------------------------------------------------------------------
// Busca local: sem IA, responde com frases montadas a partir dos números.
// ------------------------------------------------------------------
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9% ]+/g, " ").replace(/\s+/g, " ").trim();
const PARADAS = new Set("a o os as um uma de do da dos das em no na nos nas e ou que qual quais quanto quantos quanta quantas como esta estao e são sao foi tem ha para por com sobre penedo cidade municipio me diga mostre mostra fale fala qual quero saber hoje atual atualmente numero numeros dado dados taxa indice total tem existe existem o".split(" "));
const radical = (t: string) => (t.length > 4 ? t.replace(/(oes|aes|ais|eis|ns|es|s)$/, "") : t);
const termos = (s: string) => norm(s).split(" ").filter(t => t.length > 1 && !PARADAS.has(t)).map(radical);

// palavras do dia a dia → códigos do painel (o que mais se pergunta)
const ATALHOS: [RegExp, string[]][] = [
  [/mortalidade infantil|bebes? (que )?morre|morte de bebe/, ["sim.tmi_3a"]],
  [/pre ?natal|gestante|gravida/, ["sinasc.pct_prenatal_7mais", "sisab.prenatal"]],
  [/vacina|polio|imuniza/, ["vac.cob_polio"]],
  [/medico/, ["cnes.vinculos_medicos_sus_por_mil_hab"]],
  [/leito|hospital/, ["cnes.leitos_sus_por_mil"]],
  [/posto de saude|saude da familia|atencao (primaria|basica)|ubs|psf|esf/, ["cnes.cobertura_potencial_esf"]],
  [/hipertens|pressao alta/, ["sisab.hipertensao"]],
  [/diabet/, ["sisab.diabetes"]],
  [/gast\w* (com|em|na) (a )?saude|dinheiro da saude|invest\w* (em|na) saude|orcamento da saude/, ["siops.pc_desp"]],
  [/ideb|nota da educacao|qualidade do ensino|aprendiza/, ["ideb.ai", "ideb.af", "ideb.em"]],
  [/alfabetiza|analfabet|ler e escrever/, ["educ.taxa_alfabetizacao_15_mais"]],
  [/creche/, ["escolar.mat_creche"]],
  [/matricula|aluno/, ["escolar.mat_fund", "escolar.alunos_por_prof"]],
  [/bolsa familia/, ["mds.pbf_familias", "mds.pbf_valor_ano", "mds.pct_pbf_cad"]],
  [/cadastro unico|cadunico/, ["mds.cad_familias", "mds.pct_cad"]],
  [/pobreza|pobre|baixa renda/, ["mds.pct_pobreza", "mds.pct_cad"]],
  [/pib|riqueza|economia (de|da)/, ["econ.pib", "econ.pib_per_capita"]],
  [/emprego|trabalh|carteira assinada|ocupad/, ["ibgecid.pop_ocupada_pct", "ibgecid.salario_medio_sm"]],
  [/salario|renda media|quanto ganha/, ["ibgecid.salario_medio_sm"]],
  [/arrecada|receita|imposto/, ["siconfi.receitas", "siops.receita_lc141"]],
  [/esgoto|saneamento/, ["san.pct_esgoto_adequado", "san.pct_esgoto_rede"]],
  [/agua/, ["san.pct_agua_rede_geral", "san.pct_agua_canalizada_dentro"]],
  [/lixo|coleta/, ["san.pct_lixo_coletado"]],
  [/banheiro/, ["san.pct_sem_banheiro"]],
  [/populacao|habitantes|moradores|quantas pessoas (moram|vivem)|tamanho da cidade/, ["pop.total"]],
  [/idoso|envelhec|terceira idade/, ["pop.pct_60_mais", "pop.indice_envelhecimento"]],
  [/crianca|jovens|adolescente/, ["pop.pct_menor_15"]],
  [/violencia|homicid|assassin/, ["sinan.tx_violencia", "sim.tx_homicidios_3a"]],
  [/gravidez na adolesc|maes? adolescente|adolescentes? gravida|gravidez precoce/, ["sinasc.pct_maes_adolescentes"]],
  [/quilombola/, ["pop.pct_quilombola", "pop.quilombola"]],
];
const ASSUNTO_TERMO: [RegExp, string][] = [
  [/saude|sus|hospital|doenca/, "saude"], [/educa|escola|ensino/, "educacao"], [/assistencia|social|cras|vulner/, "assistencia"],
  [/econom|trabalho|renda|emprego/, "economia"], [/saneamento|moradia|esgoto|agua|lixo/, "saneamento"], [/populacao|demograf|territorio/, "populacao"],
];

// "6,3 nota de 0 a 10" lê mal: a nota vai entre parênteses
const vt = (i: Indicador, x: number | null) => (i.un === "nota de 0 a 10" && x != null ? `${valorTexto({ un: "", casas: i.casas }, x)} (nota de 0 a 10)` : valorTexto(i, x));
function frase(p: Painel, i: Indicador) {
  const v = vt(i, valorRef(i));
  let s = `${i.curto || i.nome}: ${v} em ${periodoTela(i.ref, true)}${provisorio(i) ? " (dado provisório)" : ""} [[${i.id}]].`;
  const c = contraAlagoas(i), a = c ? null : contraAnterior(i), pos = posicao(p, i);
  if (c) s += ` Fica ${c.texto}${c.juizo ? `, ${c.juizo}` : ""}.`;
  else if (a) s += a.igual ? ` É o mesmo que em ${a.texto.replace(/^igual a /, "")}.` : ` São ${a.texto}.`;
  if (pos && i.melhor) s += ` É o ${pos.texto}.`;
  return s;
}

export function responderLocal(p: Painel, pergunta: string): { texto: string; ids: string[] } {
  const ix = indice(p), q = norm(pergunta);
  const assunto = ASSUNTO_TERMO.find(([re]) => re.test(q))?.[1];
  const nomeAssunto = ASSUNTOS.find(a => a.id === assunto)?.nome.toLowerCase();
  const doAssunto = (id: string) => !assunto || ix[id]?.assunto === assunto;
  const lista = (tom: "ruim" | "bom", n: number) => ordenar(p, p.leituras.filter(l => ix[l.i] && SEV[l.sev].tom === tom && doAssunto(l.i)), !assunto).slice(0, n);
  const itens = (ls: ReturnType<typeof lista>) => ls.map(l => {
    const i = ix[l.i];
    const f = l.regra === "comparacao" ? `Penedo ${vt(i, l.pen)}, Alagoas ${vt(i, l.ref)} (${periodoTela(l.p)})` : `de ${vt(i, l.ref)} (${periodoTela(l.p0)}) para ${vt(i, l.pen)} (${periodoTela(l.p)})`;
    return `- ${SEV[l.sev].rot}: ${i.curto || i.nome}. ${f} [[${i.id}]]`;
  }).join("\n");
  const fim = (texto: string) => separar(texto, ix);

  const querRuim = /alerta|problema|pior|atencao|preocup|ruim|mal\b|desafio|gargalo|critico|priorid/.test(q);
  const querBom = /vai bem|ponto forte|pontos fortes|melhor|positiv|destaque|avanc|orgulh|conquista/.test(q);
  const diretos = ATALHOS.filter(([re]) => re.test(q)).flatMap(([, ids]) => ids).filter(id => ix[id]?.ref);

  if (querRuim && !diretos.length) {
    const ls = lista("ruim", 5);
    return fim(ls.length ? `O que mais pede atenção${nomeAssunto ? ` em ${nomeAssunto}` : " em Penedo"}, pela comparação com Alagoas e com o próprio passado:\n${itens(ls)}` : `Nenhum número${nomeAssunto ? ` de ${nomeAssunto}` : ""} está 10% ou mais pior que Alagoas.`);
  }
  if (querBom && !diretos.length) {
    const ls = lista("bom", 5);
    return fim(ls.length ? `O que vai bem${nomeAssunto ? ` em ${nomeAssunto}` : " em Penedo"}:\n${itens(ls)}` : `Nenhum número${nomeAssunto ? ` de ${nomeAssunto}` : ""} está 10% ou mais melhor que Alagoas.`);
  }

  // busca por palavras no nome, no nome simples e no que o número mede
  const ts = termos(pergunta);
  const resumoAssunto = () => {
    const a = ASSUNTOS.find(x => x.id === assunto)!;
    const ruins = lista("ruim", 2), boas = lista("bom", 2);
    const dest = a.destaques.map(d => ix[d]).filter(i => i?.ref).slice(0, 2);
    return fim([`Um resumo de ${a.nome.toLowerCase()} em Penedo:`, ...dest.map(i => "- " + frase(p, i)), ruins.length ? itens(ruins) : "", boas.length ? itens(boas) : ""].filter(Boolean).join("\n"));
  };
  // pergunta só sobre o assunto ("como está a saúde?"): resumo do assunto, não uma lista de nomes parecidos
  if (assunto && !ts.some(t => !ASSUNTO_TERMO.some(([re]) => re.test(t)))) return resumoAssunto();
  if (ts.length || diretos.length) {
    // os atalhos entram como reforço na mesma fila: um nome mais específico ("leitos de UTI") ainda vence o geral
    const todos = p.indicadores.filter(i => i.ref).map(i => {
      const nome = termos(`${i.curto ?? ""} ${i.nome}`), resto = termos(`${i.mede ?? ""} ${i.grupo}`);
      let noNome = 0, noResto = 0, cobertos = 0;
      for (const t of ts) { if (nome.includes(t)) { noNome += 3; cobertos++; } else if (nome.some(n => n.startsWith(t) || t.startsWith(n))) { noNome += 2; cobertos++; } else if (resto.includes(t)) noResto += 1; }
      const direto = diretos.includes(i.id);
      let s = (noNome + noResto) / Math.sqrt(ts.length || 1);
      if (direto) s += 1.2 - diretos.indexOf(i.id) * 0.01;
      if (s > 0) { if (i.curto) s += 0.5; if (!i.soma) s += 0.2; }
      // com atalho na pergunta, só entra outro número se o nome dele tiver todas as palavras ("leitos de UTI")
      return { i, s, direto, forte: direto || (diretos.length ? cobertos === ts.length && ts.length > 0 : noNome > 0) };
    }).sort((a, b) => b.s - a.s);
    // quem bate no nome (ou num atalho) vem antes; só a descrição vale se nada mais bater
    const fortes = todos.filter(x => x.forte && (x.direto || x.s >= 1.6));
    const base = fortes.length ? fortes : todos.filter(x => x.s >= 2.2);
    const pontos = base.filter(x => x.direto || x.s >= base[0].s * 0.55);
    if (pontos.length) return fim(pontos.slice(0, 3).map(x => frase(p, x.i)).join("\n"));
  }
  if (assunto) return resumoAssunto();
  return { texto: "Não encontrei esse número no painel. Tente com outras palavras (por exemplo: mortalidade infantil, IDEB, Bolsa Família, esgoto, médicos) ou use a busca em “Procurar um número”.", ids: [] };
}
