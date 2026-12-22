// Os seis assuntos do painel: nome simples, ícone, os números de destaque e a ordem dos grupos.
// O dado vem de painel.json; aqui só se decide o que aparece primeiro e com que nome.
import type { AssuntoId } from "../lib/painel";

export interface Grupo { id: string; nome: string; ids?: string[] }
export interface Assunto {
  id: AssuntoId; nome: string; icone: string; cor: string; frase: string; intro: string;
  destaques: string[]; grupos: Grupo[];
}

export const ASSUNTOS: Assunto[] = [
  {
    id: "saude", nome: "Saúde", icone: "saude", cor: "var(--coral-fill)",
    frase: "Postos de saúde, mães e bebês, vacinas, hospitais, internações e o dinheiro do SUS.",
    intro: "Como está a saúde de quem mora em Penedo: a atenção primária, o pré-natal, as vacinas, a rede de hospitais e profissionais, as internações, as causas de morte e quanto se gasta.",
    destaques: ["sim.tmi_3a", "sinasc.pct_prenatal_7mais", "cnes.cobertura_potencial_esf", "sisab.hipertensao", "vac.cob_polio", "cnes.vinculos_medicos_sus_por_mil_hab", "cnes.leitos_sus_por_mil", "siops.pc_desp"],
    grupos: [
      { id: "aps", nome: "Postos de saúde (atenção primária)" },
      { id: "materno_infantil", nome: "Mães e bebês" },
      { id: "vacinacao", nome: "Vacinação" },
      { id: "rede", nome: "Hospitais, aparelhos e profissionais" },
      { id: "urgencia", nome: "Urgência e UTI" },
      { id: "internacoes", nome: "Internações" },
      { id: "ambulatorial", nome: "Exames e consultas" },
      { id: "mortalidade", nome: "Causas de morte" },
      { id: "epidemiologia", nome: "Doenças e notificações" },
      { id: "saude_mental", nome: "Saúde mental" },
      { id: "financiamento", nome: "Dinheiro da saúde" },
      { id: "saude_suplementar", nome: "Planos de saúde" },
    ],
  },
  {
    id: "educacao", nome: "Educação", icone: "educacao", cor: "var(--pri-fill)",
    frase: "IDEB, matrículas da creche ao ensino médio, escolas, professores e alfabetização.",
    intro: "Quanto os alunos aprendem (IDEB), quantas crianças e jovens estão matriculados, quantas escolas e professores a cidade tem e como está a alfabetização.",
    destaques: ["ideb.ai", "ideb.af", "ideb.em", "ibgecid.escolarizacao_6_14", "educ.taxa_alfabetizacao_15_mais", "escolar.mat_fund", "escolar.mat_creche", "escolar.alunos_por_prof"],
    grupos: [
      { id: "aprendizagem", nome: "Aprendizagem (IDEB)" },
      { id: "matriculas", nome: "Matrículas" },
      { id: "escolas", nome: "Escolas e professores" },
      { id: "alfabetizacao", nome: "Alfabetização e frequência" },
      { id: "criancas", nome: "Crianças e jovens da cidade", ids: ["pop.0_4", "pop.0_14", "pop.pct_menor_15", "sinasc.nascidos_vivos", "sinasc.pct_maes_adolescentes"] },
    ],
  },
  {
    id: "assistencia", nome: "Assistência social", icone: "mao", cor: "var(--violeta-tx)",
    frase: "Cadastro Único, Bolsa Família, pobreza e quem mais precisa de proteção.",
    intro: "Quantas famílias estão no Cadastro Único e no Bolsa Família, quanto dinheiro do programa chega à cidade e quais grupos precisam de mais atenção da rede de proteção.",
    destaques: ["mds.pct_cad", "mds.cad_familias", "mds.pbf_familias", "mds.pct_pobreza", "mds.pbf_valor_ano", "mds.pct_pbf_cad", "pop.pct_quilombola", "sinan.tx_violencia"],
    grupos: [
      { id: "social", nome: "Cadastro Único e Bolsa Família" },
      { id: "protecao", nome: "Quem mais precisa de proteção", ids: ["pop.quilombola", "pop.pct_quilombola", "pop.indigena", "pop.60_mais", "pop.pct_60_mais", "pop.0_4", "sinasc.pct_maes_adolescentes", "sinasc.maes_10_14"] },
      { id: "violencia", nome: "Violência e rede de apoio", ids: ["sinan.violencia", "sinan.tx_violencia", "sinan.autoprovocada", "sinan.tx_autoprovocada", "sim.tx_homicidios_3a", "cnes.vinculos_assistentes_sociais", "cnes.vinculos_psicologos_por_100mil_hab", "cnes.est_caps"] },
    ],
  },
  {
    id: "economia", nome: "Trabalho e renda", icone: "economia", cor: "var(--ambar-fill)",
    frase: "PIB, setores da economia, emprego formal, salário e as contas da prefeitura.",
    intro: "Quanto a economia de Penedo produz, de onde vem essa riqueza, quantas pessoas têm emprego formal, quanto ganham e quanto a prefeitura arrecada.",
    destaques: ["econ.pib", "econ.pib_per_capita", "ibgecid.salario_medio_sm", "ibgecid.pop_ocupada_pct", "econ.pct_vab_agropecuaria", "econ.pct_vab_adm_publica", "siconfi.receitas", "siops.receita_lc141"],
    grupos: [
      { id: "economia_rural", nome: "Economia (PIB e setores)" },
      { id: "trabalho", nome: "Emprego e salário" },
      { id: "prefeitura", nome: "Contas da prefeitura", ids: ["siconfi.receitas", "siops.receita_lc141", "siops.pct_asps", "siops.desp_total"] },
    ],
  },
  {
    id: "saneamento", nome: "Saneamento e moradia", icone: "gota", cor: "var(--verde-fill)",
    frase: "Água, esgoto, banheiro, coleta de lixo e as ruas da cidade.",
    intro: "Como chega a água às casas, para onde vai o esgoto, quem tem banheiro e coleta de lixo, e as doenças ligadas à falta de saneamento.",
    destaques: ["san.pct_esgoto_adequado", "san.pct_esgoto_rede", "san.pct_agua_rede_geral", "san.pct_agua_canalizada_dentro", "san.pct_lixo_coletado", "san.pct_sem_banheiro", "ibgecid.arborizacao_vias", "ibgecid.internacoes_diarreia"],
    grupos: [
      { id: "determinantes", nome: "Esgoto, banheiro e lixo" },
      { id: "agua_canal", nome: "Água" },
      { id: "doencas", nome: "Doenças ligadas ao saneamento", ids: ["ibgecid.internacoes_diarreia", "sih.tx_infecciosas", "arbo.dengue_casos", "arbo.tx_dengue", "arbo.chik_casos"] },
    ],
  },
  {
    id: "populacao", nome: "População", icone: "pessoas", cor: "var(--pri-marca)",
    frase: "Quantos somos, idade, campo e cidade, quilombolas e indígenas.",
    intro: "Quantas pessoas moram em Penedo, como a população está envelhecendo, quem vive no campo e na cidade e as comunidades quilombolas e indígenas.",
    destaques: ["pop.total", "pop.pct_60_mais", "pop.pct_menor_15", "pop.indice_envelhecimento", "pop.pct_rural", "pop.pct_quilombola", "terr.densidade_demografica", "terr.area_km2"],
    grupos: [{ id: "territorio", nome: "População e território" }],
  },
];

export const assunto = (id?: string) => ASSUNTOS.find(a => a.id === id);
