// Catálogo de fontes, selos e áreas. É a fonte da verdade do metadado: a tela nunca escreve fonte "solta".
import publicosJson from "./publicos.json";

export type SeloId = "oficial" | "calculo" | "proprio" | "terceiros" | "registro";
export type AreaId = "pessoas" | "economia" | "financas" | "educacao" | "saude";

export interface IndicadorPublico {
  id: string; area: AreaId; nome: string; unidade: string; formato: "int" | "dec1" | "dec2" | "brl";
  selo: SeloId; fonte: string; valor: number; periodo: string; serie: [string, number][];
  coletado_em: string; o_que_mede: string; maior_e_melhor?: boolean; conta?: string; ressalva?: string; aviso?: string;
  comparador?: { nome: string; valor: number; periodo: string; valor_penedo?: number }; nivel?: number;
  extras?: { texto: string; conta: string }[];
}
export interface Publicos {
  municipio: { nome: string; uf: string; ibge7: string }; coletado_em: string;
  coletas: { etapa: string; status: string; erro?: string }[];
  malha: { type: string; coordinates: unknown } | null; indicadores: IndicadorPublico[];
}
export const publicos = publicosJson as unknown as Publicos;

export const SELOS: Record<SeloId, { nome: string; curto: string; explica: string }> = {
  oficial: { nome: "Fonte oficial", curto: "Fonte oficial", explica: "Número exatamente como o órgão publica. Nenhuma conta feita aqui." },
  calculo: { nome: "Conta feita aqui", curto: "Conta simples", explica: "Conta simples sobre números oficiais (taxa, soma, divisão). A conta fica escrita no cartão." },
  proprio: { nome: "Índice próprio", curto: "Índice próprio", explica: "Combinação de dados com pesos definidos pelo projeto, com a regra publicada na metodologia. Ainda não há nenhum neste painel." },
  terceiros: { nome: "Outra instituição", curto: "Outra instituição", explica: "Reproduzido de uma instituição de pesquisa, sem recalcular." },
  registro: { nome: "Lançado pela secretaria", curto: "Secretaria", explica: "Lançado por servidor da secretaria responsável no painel interno, com autoria registrada." },
};

export const AREAS: Record<AreaId, string> = {
  pessoas: "Pessoas e território", economia: "Economia e trabalho", financas: "Finanças municipais", educacao: "Educação", saude: "Saúde",
};

export interface Fonte {
  id: string; nome: string; orgao: string; link: string; entrega: string; periodicidade: string; defasagem: string;
  situacao: "ok" | "fora" | "interno"; uso: "vitrine" | "painel" | "ambos";
}
export const FONTES: Fonte[] = [
  { id: "ibge-estimativas", nome: "Estimativas de População", orgao: "IBGE", link: "https://sidra.ibge.gov.br/tabela/6579", entrega: "População residente estimada (tabela 6579)", periodicidade: "Anual", defasagem: "Publicada em agosto do próprio ano", situacao: "ok", uso: "ambos" },
  { id: "ibge-censo", nome: "Censo Demográfico", orgao: "IBGE", link: "https://sidra.ibge.gov.br/tabela/4709", entrega: "População recenseada e escolarização", periodicidade: "Decenal", defasagem: "Censo de 2022", situacao: "ok", uso: "vitrine" },
  { id: "ibge-pib", nome: "PIB dos Municípios", orgao: "IBGE", link: "https://sidra.ibge.gov.br/tabela/5938", entrega: "PIB a preços correntes (tabela 5938)", periodicidade: "Anual", defasagem: "Cerca de 2 anos", situacao: "ok", uso: "vitrine" },
  { id: "ibge-cidades", nome: "IBGE Cidades", orgao: "IBGE", link: "https://cidades.ibge.gov.br/brasil/al/penedo/panorama", entrega: "Área territorial e PIB per capita", periodicidade: "Anual", defasagem: "Varia por indicador", situacao: "ok", uso: "vitrine" },
  { id: "ibge-cempre", nome: "Cadastro Central de Empresas (CEMPRE)", orgao: "IBGE", link: "https://cidades.ibge.gov.br/brasil/al/penedo/pesquisa/19/0", entrega: "Salário médio e pessoal ocupado formal", periodicidade: "Anual", defasagem: "Cerca de 2 anos", situacao: "ok", uso: "vitrine" },
  { id: "siconfi", nome: "Siconfi (via IBGE Cidades)", orgao: "Tesouro Nacional", link: "https://siconfi.tesouro.gov.br", entrega: "Receitas orçamentárias realizadas", periodicidade: "Anual", defasagem: "Cerca de 1 ano", situacao: "ok", uso: "vitrine" },
  { id: "inep", nome: "IDEB (via IBGE Cidades)", orgao: "INEP / MEC", link: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb", entrega: "IDEB da rede pública, anos iniciais e finais", periodicidade: "Bienal", defasagem: "Divulgado no ano seguinte à prova", situacao: "ok", uso: "vitrine" },
  { id: "datasus-sim", nome: "SIM e SINASC (via IBGE Cidades)", orgao: "Ministério da Saúde", link: "https://datasus.saude.gov.br", entrega: "Taxa de mortalidade infantil", periodicidade: "Anual", defasagem: "1 a 2 anos; anos recentes podem ser revisados", situacao: "ok", uso: "vitrine" },
  { id: "datasus-cnes", nome: "CNES · Dados Abertos da Saúde", orgao: "Ministério da Saúde", link: "https://apidadosabertos.saude.gov.br", entrega: "Estabelecimentos de saúde cadastrados", periodicidade: "Contínua", defasagem: "Posição do dia da coleta", situacao: "ok", uso: "ambos" },
  { id: "infodengue", nome: "InfoDengue", orgao: "Fiocruz e FGV", link: "https://info.dengue.mat.br", entrega: "Casos de dengue por semana epidemiológica", periodicidade: "Semanal", defasagem: "Dias; a última semana ainda recebe notificações", situacao: "ok", uso: "vitrine" },
  { id: "ibge-malhas", nome: "Malhas Territoriais", orgao: "IBGE", link: "https://servicodados.ibge.gov.br/api/docs/malhas", entrega: "Contorno oficial do município", periodicidade: "Anual", defasagem: "—", situacao: "ok", uso: "ambos" },
  { id: "mds-misocial", nome: "MI Social (Cadastro Único, Bolsa Família, SUAS)", orgao: "MDS", link: "https://www.gov.br/mds/pt-br/avisos", entrega: "Famílias no CadÚnico, Bolsa Família, CRAS e CREAS", periodicidade: "Mensal", defasagem: "1 a 4 meses", situacao: "fora", uso: "painel" },
  { id: "secretarias", nome: "Lançamentos das secretarias", orgao: "Prefeitura de Penedo", link: "", entrega: "Atendimentos na atenção básica, cobertura vacinal e outros registros internos", periodicidade: "Mensal", defasagem: "Depende do lançamento", situacao: "interno", uso: "painel" },
];
export const fonte = (id: string) => FONTES.find(f => f.id === id);

// Data do teste de cada endpoint (registrar sempre que o catálogo for revisado)
export const FONTES_TESTADAS_EM = "09/12/2026";
