// Monta public/assistente.txt: o resumo, em texto, de todos os números do painel.
// É a única coisa que o assistente lê para responder (função penedo-assistente, no EVA).
// Roda depois de montar-painel.mjs. Uma linha por indicador: código | nome | valor de Penedo | comparação | fonte.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const raiz = new URL("../", import.meta.url);
const p = JSON.parse(await readFile(new URL("src/data/painel.json", raiz), "utf8"));
const ts = await readFile(new URL("src/lib/painel.ts", raiz), "utf8");
const assuntosTs = await readFile(new URL("src/data/assuntos.ts", raiz), "utf8");

// nomes do dia a dia e duplicados: as mesmas listas que o site usa (src/lib/painel.ts)
const CURTOS = Object.fromEntries([...ts.slice(ts.indexOf("const CURTOS"), ts.indexOf("};", ts.indexOf("const CURTOS"))).matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map(m => [m[1], m[2]]));
const fora = new Set([...(/const fora = new Set\(\[([^\]]+)\]/.exec(ts)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map(m => m[1]));
const ASSUNTO = Object.fromEntries([...assuntosTs.matchAll(/id: "(\w+)", nome: "([^"]+)", icone/g)].map(m => [m[1], m[2]]));
const GRUPO = Object.fromEntries([...assuntosTs.matchAll(/\{ id: "(\w+)", nome: "([^"]+)"/g)].map(m => [m[1], m[2]]));

const nf = c => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function reais(v) {
  const a = Math.abs(v);
  if (a >= 1e9) return "R$ " + nf(2).format(v / 1e9) + (v / 1e9 >= 2 ? " bilhões" : " bilhão");
  if (a >= 1e6) return "R$ " + nf(1).format(v / 1e6) + (v / 1e6 >= 2 ? " milhões" : " milhão");
  return "R$ " + nf(a < 100 ? 2 : 0).format(v);
}
function valor(i, v) {
  if (v == null || !isFinite(v)) return null;
  if (i.un === "%") return nf(Math.min(i.casas, 1)).format(v) + "%";
  if (i.un === "R$") return reais(v);
  if (i.un === "R$ mil") return reais(v * 1000);
  if (i.un.startsWith("R$ ")) return reais(v) + " " + i.un.slice(3);
  return nf(Math.abs(v) >= 1000 ? 0 : i.casas).format(v) + " " + i.un;
}
function periodo(s) {
  let m = /^(\d{4})-(\d{2})$/.exec(s); if (m) return `${MESES[+m[2] - 1]}/${m[1]}`;
  m = /^(\d{4})-Q(\d)$/.exec(s); if (m) return `${m[2]}º quadrimestre de ${m[1]}`;
  return s;
}
// valor sem repetir a unidade (para comparações e histórico)
const curto = (i, v) => { const t = valor(i, v); return t == null ? null : i.un === "%" || i.un.startsWith("R$") ? t : t.slice(0, t.length - i.un.length - 1); };
const fonte = id => (p.fontes[id]?.nome ?? id).split(/ — | \(/)[0];

const inds = p.indicadores.filter(i => !fora.has(i.id) && i.ref);
const ix = Object.fromEntries(inds.map(i => [i.id, i]));
const linhas = [];
for (const a of Object.keys(ASSUNTO)) {
  linhas.push("", `## ${ASSUNTO[a]}`);
  for (const i of inds.filter(x => x.assunto === a)) {
    const k = i.periodos.indexOf(i.ref), pen = i.pen[k];
    if (pen == null) continue;
    const partes = [`${i.id} | ${CURTOS[i.id] ?? i.nome}${CURTOS[i.id] && CURTOS[i.id] !== i.nome ? ` (nome técnico: ${i.nome})` : ""} | tema: ${GRUPO[i.grupo] ?? i.grupo}`];
    partes.push(`Penedo em ${periodo(i.ref)}: ${valor(i, pen)}${i.prelim.includes(i.ref) ? " (dado provisório)" : ""}`);
    if (!i.soma) {
      const al = curto(i, i.al[k]), br = curto(i, i.br[k]);
      if (al) partes.push(`Alagoas: ${al}`);
      if (br) partes.push(`Brasil: ${br}`);
      if (i.melhor) partes.push(i.melhor === 1 ? "maior é melhor" : "menor é melhor");
      if (i.mun && i.mun[p.penedo_idx] != null) {
        const meu = i.mun[p.penedo_idx], vs = i.mun.filter(v => v != null);
        const acima = vs.filter(v => v > meu).length, abaixo = vs.filter(v => v < meu).length;
        partes.push(i.melhor ? `${(i.melhor === 1 ? acima : abaixo) + 1}º de ${vs.length} municípios de AL (1º é o melhor)` : `${acima + 1}º maior de ${vs.length} municípios de AL`);
      }
    } else partes.push("contagem");
    // até 4 pontos anteriores completos, para falar de evolução
    const hist = i.periodos.map((per, j) => [per, i.pen[j]]).filter(([per, v], j) => j < k && v != null && !i.incompletos.includes(per)).slice(-3);
    if (hist.length) partes.push("antes: " + hist.map(([per, v]) => `${periodo(per)} ${curto(i, v)}`).join("; "));
    partes.push("fonte: " + [...new Set(i.fontes.map(fonte))].join(" + "));
    linhas.push(partes.join(" | "));
  }
}

const ROT = { alerta: "ALERTA (20% ou mais pior que Alagoas)", atencao: "ATENÇÃO (10% a 20% pior que Alagoas)", forte: "PONTO FORTE (10% ou mais melhor que Alagoas)", melhora: "MELHOROU (10% ou mais em três períodos)", piora: "PIOROU (10% ou mais em três períodos)" };
const leituras = p.leituras.filter(l => ix[l.i]).map(l => {
  const i = ix[l.i];
  const frase = l.regra === "comparacao" ? `Penedo ${valor(i, l.pen)}, Alagoas ${valor(i, l.ref)}, em ${periodo(l.p)}` : `passou de ${valor(i, l.ref)} (${periodo(l.p0)}) para ${valor(i, l.pen)} (${periodo(l.p)})`;
  return `${ROT[l.sev]} | ${ASSUNTO[i.assunto]} | ${l.i} | ${CURTOS[l.i] ?? i.nome} | ${frase}`;
});

const texto = [
  `Painel Penedo Inteligente. Município: Penedo (Alagoas), ${p.municipio.rs}. Dados coletados em ${p.observatorio_em?.slice(0, 10)}.`,
  `${inds.length} indicadores de ${Object.keys(p.fontes).length} fontes oficiais. Cada linha: código | nome | tema | valor de Penedo e período | Alagoas e Brasil no mesmo período e na mesma unidade | posição no estado | valores anteriores | fonte. \"contagem\" = total, que não se compara com o estado.`,
  "Regras do painel: período incompleto não entra na comparação; contagem não se compara com o estado; o que falta aparece como sem dado.",
  "", "# LEITURAS (o que as regras do painel encontraram)", ...leituras,
  "", "# INDICADORES", ...linhas,
].join("\n");
await mkdir(new URL("public/", raiz), { recursive: true });
await writeFile(new URL("public/assistente.txt", raiz), texto);
console.log(`assistente.txt: ${inds.length} indicadores, ${leituras.length} leituras, ${(texto.length / 1024).toFixed(0)} KB`);
