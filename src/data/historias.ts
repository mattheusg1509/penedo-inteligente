// Como cada número é contado para quem não lida com dados no dia a dia:
// uma pergunta, uma resposta curta, um desenho e uma explicação sem jargão.
// Os VALORES vêm sempre de publicos.json; aqui só há texto e escolha de desenho.
import { AreaId, IndicadorPublico, publicos } from "./catalogo";

export type Visual = "bonecos" | "contorno" | "colunas" | "comparar" | "regua" | "quadradinhos" | "semanas" | "linha" | "nenhum";

export interface Historia {
  pergunta: string;
  resposta: (i: IndicadorPublico) => { grande: string; unidade?: string };
  frase: (i: IndicadorPublico) => string;
  visual: Visual;
  entenda: string;
}

const n0 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
const n1 = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const reais = (v: number) => {
  if (v >= 1e9) { const b = v / 1e9; return `R$ ${b.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} ${b < 2 ? "bilhão" : "bilhões"}`; }
  if (v >= 1e6) return `R$ ${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} milhões`;
  return `R$ ${n0(v)}`;
};

export const HISTORIAS: Record<string, Historia> = {
  pop_estimada: {
    pergunta: "Quantas pessoas moram em Penedo?",
    resposta: i => ({ grande: n0(i.valor), unidade: "pessoas" }),
    frase: i => `É a estimativa do IBGE para ${i.periodo}.`,
    visual: "bonecos",
    entenda: "O IBGE faz uma conta todo ano para estimar quantas pessoas moram em cada cidade. Entre um Censo e outro, é o número oficial usado, por exemplo, para dividir recursos federais.",
  },
  pop_censo: {
    pergunta: "Quantas pessoas o último Censo contou?",
    resposta: i => ({ grande: n0(i.valor), unidade: "pessoas" }),
    frase: i => `Contagem feita de casa em casa pelo Censo ${i.periodo}.`,
    visual: "nenhum",
    entenda: "O Censo visita todos os domicílios do país. É a contagem mais completa que existe e serve de base para as estimativas dos anos seguintes.",
  },
  area: {
    pergunta: "Qual é o tamanho do município?",
    resposta: i => ({ grande: n1(i.valor), unidade: "km²" }),
    frase: () => "Somando cidade, povoados e zona rural.",
    visual: "contorno",
    entenda: "Área oficial do município calculada pelo IBGE, dentro dos limites mostrados no mapa.",
  },
  densidade: {
    pergunta: "Quantas pessoas vivem em cada quilômetro quadrado?",
    resposta: i => ({ grande: n0(i.valor), unidade: "pessoas por km²" }),
    frase: () => "É uma média: a cidade é bem mais cheia que a zona rural.",
    visual: "nenhum",
    entenda: "É a população dividida pela área do município. Um quilômetro quadrado é um quadrado de 1 km de cada lado.",
  },
  pib: {
    pergunta: "Quanto a economia de Penedo produz em um ano?",
    resposta: i => ({ grande: reais(i.valor) }),
    frase: i => `Soma de tudo o que foi produzido e vendido na cidade em ${i.periodo}.`,
    visual: "colunas",
    entenda: "O PIB soma o valor de tudo o que empresas, comércio, serviços, agricultura e governo produziram no município no ano. Os valores não descontam a inflação, então parte do crescimento é só aumento de preços.",
  },
  pib_pc: {
    pergunta: "Quanto isso dá por morador?",
    resposta: i => ({ grande: `R$ ${n0(i.valor)}`, unidade: "por pessoa, no ano" }),
    frase: i => `É o PIB de ${i.periodo} dividido pela população.`,
    visual: "colunas",
    entenda: "O PIB por pessoa ajuda a comparar cidades de tamanhos diferentes. Não é o salário de ninguém: é uma média da riqueza produzida.",
  },
  salario: {
    pergunta: "Quanto ganha, em média, quem tem carteira assinada?",
    resposta: i => ({ grande: n1(i.valor), unidade: "salários mínimos" }),
    frase: i => `Média de quem trabalha com carteira assinada em Penedo, em ${i.periodo}.`,
    visual: "comparar",
    entenda: "Conta só os empregos formais (com carteira assinada ou servidores). Quem trabalha por conta própria ou na informalidade não entra nessa média.",
  },
  pop_ocupada: {
    pergunta: "Quantos moradores têm emprego formal?",
    resposta: i => ({ grande: n0(i.valor), unidade: "em cada 100 moradores" }),
    frase: i => `Pessoas com emprego formal em ${i.periodo}, contando toda a população, inclusive crianças e idosos.`,
    visual: "quadradinhos",
    entenda: "Divide o número de pessoas com emprego formal pela população inteira. Por isso o número parece baixo: crianças, idosos e quem trabalha na informalidade estão no total.",
  },
  receitas: {
    pergunta: "Quanto dinheiro a prefeitura arrecadou?",
    resposta: i => ({ grande: reais(i.valor) }),
    frase: i => `Tudo o que entrou nos cofres da prefeitura em ${i.periodo}: impostos, repasses do Estado e da União.`,
    visual: "colunas",
    entenda: "Inclui impostos da própria prefeitura (como IPTU e ISS) e os repasses do governo estadual e federal (como o FPM e o ICMS). Os valores não descontam a inflação.",
  },
  ideb_ai: {
    pergunta: "Como vão as escolas públicas do 1º ao 5º ano?",
    resposta: i => ({ grande: n1(i.valor), unidade: "de 0 a 10" }),
    frase: i => `Nota do IDEB das escolas públicas em ${i.periodo}.`,
    visual: "regua",
    entenda: "O IDEB junta duas coisas: o resultado dos alunos nas provas de português e matemática e quantos são aprovados de ano. Vai de 0 a 10 e sai a cada dois anos.",
  },
  ideb_af: {
    pergunta: "E do 6º ao 9º ano?",
    resposta: i => ({ grande: n1(i.valor), unidade: "de 0 a 10" }),
    frase: i => `Nota do IDEB das escolas públicas em ${i.periodo}.`,
    visual: "regua",
    entenda: "Mesma conta do IDEB, para os anos finais do ensino fundamental. Costuma ser mais baixa que a dos anos iniciais em todo o país.",
  },
  escolarizacao: {
    pergunta: "Quantas crianças de 6 a 14 anos estão na escola?",
    resposta: i => ({ grande: n0(i.valor), unidade: "em cada 100 crianças" }),
    frase: i => `Segundo o Censo ${i.periodo} (${n1(i.valor)}%).`,
    visual: "quadradinhos",
    entenda: "Mostra quantas crianças e adolescentes nessa idade frequentavam escola na data do Censo.",
  },
  mort_infantil: {
    pergunta: "Quantos bebês morrem antes de completar 1 ano?",
    resposta: i => ({ grande: n0(i.valor), unidade: "em cada 1.000 nascidos" }),
    frase: i => `Taxa de ${i.periodo} (${n1(i.valor)} por mil). Quanto menor, melhor.`,
    visual: "comparar",
    entenda: "Para cada mil bebês que nascem vivos, quantos morrem antes de fazer 1 ano. Em cidades do tamanho de Penedo, poucos casos já mexem muito na taxa, por isso ela sobe e desce de um ano para o outro.",
  },
  cnes: {
    pergunta: "Quantos lugares de atendimento de saúde existem?",
    resposta: i => ({ grande: n0(i.valor), unidade: "estabelecimentos" }),
    frase: () => "Postos, clínicas, consultórios, laboratórios e hospitais, públicos e privados.",
    visual: "nenhum",
    entenda: "É o total de estabelecimentos com endereço em Penedo no cadastro nacional de saúde (CNES), do jeito que estava no dia da coleta.",
  },
  dengue: {
    pergunta: "Como está a dengue este ano?",
    resposta: i => ({ grande: n0(i.valor), unidade: "casos notificados" }),
    frase: i => { const m = /semana (\d+)\/(\d{4})/.exec(i.periodo); return m ? `Casos registrados em ${m[2]}, da 1ª até a ${m[1]}ª semana do ano.` : `Casos registrados ${i.periodo}.`; },
    visual: "semanas",
    entenda: "Cada barra é uma semana. Notificação é o registro do caso suspeito pelo serviço de saúde. As últimas semanas ainda recebem registros atrasados, por isso podem subir.",
  },
};

export interface Tema { id: AreaId; nome: string; curto: string; icone: string; intro: string; destaque: string }
export const TEMAS: Tema[] = [
  { id: "pessoas", nome: "População e território", curto: "População", icone: "pessoas", destaque: "pop_estimada",
    intro: "Quantas pessoas moram em Penedo e qual o tamanho do município." },
  { id: "economia", nome: "Trabalho e economia", curto: "Economia", icone: "economia", destaque: "salario",
    intro: "Quanto a cidade produz, quanto se ganha e quantas pessoas têm emprego formal." },
  { id: "financas", nome: "Dinheiro da prefeitura", curto: "Prefeitura", icone: "cofre", destaque: "receitas",
    intro: "Quanto a prefeitura arrecada para pagar os serviços públicos." },
  { id: "educacao", nome: "Educação", curto: "Educação", icone: "educacao", destaque: "ideb_ai",
    intro: "Como estão as escolas públicas e quantas crianças estão estudando." },
  { id: "saude", nome: "Saúde", curto: "Saúde", icone: "saude", destaque: "mort_infantil",
    intro: "Atendimento de saúde, vida dos bebês e dengue." },
];
export const tema = (id: string) => TEMAS.find(t => t.id === id);
export const indicadoresDo = (id: AreaId) => publicos.indicadores.filter(i => i.area === id);

/** Sinal simples a partir de regra fixa: compara com Alagoas no mesmo ano e no sentido do indicador. */
export type Sinal = { tipo: "bom" | "atencao" | "igual"; texto: string; detalhe: string } | null;
const fmtN = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
export function sinal(i: IndicadorPublico): Sinal {
  const c = i.comparador as (IndicadorPublico["comparador"] & { valor_penedo?: number }) | undefined;
  if (!c || i.maior_e_melhor === undefined) return null;
  const p = c.valor_penedo ?? i.valor;
  const dif = Math.abs(p - c.valor) / Math.abs(c.valor || 1);
  const outroAno = c.periodo !== i.periodo;
  const quando = outroAno ? ` em ${c.periodo}` : "";
  const det = outroAno
    ? `${c.periodo} é o último ano com o número de Alagoas. Naquele ano: Penedo ${fmtN(p)}, Alagoas ${fmtN(c.valor)}. Em ${i.periodo}, Penedo ficou em ${fmtN(i.valor)}.`
    : `Penedo ${fmtN(p)}, Alagoas ${fmtN(c.valor)}, os dois em ${c.periodo}.`;
  if (dif < 0.03) return { tipo: "igual", texto: `Igual à média de Alagoas${quando}`, detalhe: det };
  const melhor = i.maior_e_melhor ? p > c.valor : p < c.valor;
  return melhor ? { tipo: "bom", texto: `Melhor que a média de Alagoas${quando}`, detalhe: det }
    : { tipo: "atencao", texto: `Pior que a média de Alagoas${quando}`, detalhe: det };
}
