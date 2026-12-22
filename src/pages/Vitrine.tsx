// Página inicial pública: o painel de Penedo.
// 1) capa com a pergunta ao assistente  2) leitura em um minuto (o que pede atenção / o que vai bem, por regra)
// 3) os seis assuntos  4) números de destaque  5) como funciona. Todo número traz período e fonte.
import { useState } from "react";
import { Link } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import Contorno from "../components/Contorno";
import { CampoPergunta } from "../components/Assistente";
import { CartaoKpi, Esqueleto, ItemLeitura } from "../components/Kpi";
import { publicos } from "../data/catalogo";
import { ASSUNTOS } from "../data/assuntos";
import { abrirAssistente } from "../lib/assistente";
import { indice, ordenar, Painel, periodoTela, SEV, Sev, usePainel, valorRef, valorTela } from "../lib/painel";
import { dataBR, fmt } from "../lib/formato";
import { Icone } from "../components/ui";
import { useAuth } from "../auth";

const PASSOS = [
  { titulo: "Buscamos nos sistemas oficiais", texto: "Programas visitam o DATASUS, o IBGE, o INEP, o Ministério do Desenvolvimento Social, o Tesouro e outras fontes públicas. Ninguém digita número à mão." },
  { titulo: "Comparamos no mesmo período", texto: "Cada número de Penedo fica ao lado de Alagoas, do Brasil, dos municípios vizinhos e dos 102 municípios do estado." },
  { titulo: "Regras escritas apontam o que olhar", texto: "20% ou mais pior que Alagoas vira alerta; 10% melhor, ponto forte. Ano incompleto não entra na conta. Nenhuma leitura é opinião." },
  { titulo: "Mostramos de onde veio", texto: "Embaixo de cada número ficam a fonte, o período e o aviso de dado provisório. Qualquer pessoa pode conferir no site original." },
];
const DESTAQUES = ["pop.total", "sim.tmi_3a", "ideb.ai", "mds.pct_cad", "san.pct_esgoto_adequado", "econ.pib_per_capita", "sinasc.pct_prenatal_7mais", "cnes.vinculos_medicos_sus_por_mil_hab"];
const PERGUNTAS = ["Quais são os principais alertas?", "Como está a saúde?", "Qual é a nota do IDEB?"];
// sede do município (IBGE): marca a cidade no contorno
const SEDE = { id: "sede", lon: -36.5861, lat: -10.2903, r: 7, rotulo: "Penedo" };

export default function Vitrine() {
  const { profile } = useAuth();
  const { p } = usePainel();
  const ix = p ? indice(p) : null;
  const pop = ix?.["pop.total"], km = ix?.["terr.area_km2"];
  return (
    <LayoutPublico>
      <section className="capa">
        <div className="capa-in">
          <div className="capa-txt">
            <p className="capa-data">Dados oficiais, atualizados em {dataBR(p?.observatorio_em ?? publicos.coletado_em)}</p>
            <h1>Os números oficiais de Penedo, em linguagem simples.</h1>
            <p className="capa-lead">
              Saúde, educação, assistência social, trabalho, saneamento e população. {p ? `${p.indicadores.length} indicadores de ${Object.keys(p.fontes).length} fontes oficiais` : "Centenas de indicadores de fontes oficiais"}, comparados com Alagoas e com o Brasil.
            </p>
            <CampoPergunta />
            <div className="capa-perguntas">
              <span>Experimente:</span>
              {PERGUNTAS.map(q => <button key={q} type="button" onClick={() => abrirAssistente(q)}>{q}</button>)}
            </div>
          </div>
          <figure className="capa-mapa">
            <Contorno geo={publicos.malha} w={440} h={420} grade={false} azulejo pontos={[SEDE]} />
            <figcaption>
              <span><b>{pop ? valorTela(pop, valorRef(pop)).v : "—"}</b>moradores{pop ? ` (${periodoTela(pop.ref)})` : ""}</span>
              <span><b>{km ? fmt(valorRef(km), "dec1") : "—"}</b>km² de área</span>
              <span><b>{p?.municipio.rs.replace(" Região de Saúde", "") ?? "6ª"}</b>região de saúde de AL</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="secao" id="leitura">
        <header className="secao-cab">
          <h2>Leitura em um minuto</h2>
          <p>O que as regras encontraram ao comparar Penedo com a média de Alagoas e com o próprio passado.</p>
        </header>
        {p ? <Leitura p={p} /> : <Esqueleto n={4} />}
      </section>

      <section className="secao" id="assuntos">
        <header className="secao-cab">
          <h2>Escolha um assunto</h2>
          <p>Cada assunto abre um painel com os principais números, os gráficos e a comparação com os vizinhos.</p>
        </header>
        <div className="grade-assuntos">
          {ASSUNTOS.map(a => <CartaoAssunto key={a.id} p={p} id={a.id} />)}
        </div>
      </section>

      <section className="secao">
        <header className="secao-cab">
          <h2>Números que contam a história da cidade</h2>
          <p>Um de cada assunto. A seta compara com a média de Alagoas no mesmo período.</p>
        </header>
        {p ? <div className="grade-kpi">{DESTAQUES.map(id => ix![id]).filter(Boolean).map(i => <CartaoKpi key={i.id} p={p} i={i} destaque />)}</div> : <Esqueleto n={8} />}
        <p className="secao-mais"><Link to="/indicadores" className="btn btn-sec"><Icone n="busca" t={18} /> Procurar entre todos os números</Link></p>
      </section>

      <section id="como-funciona" className="secao">
        <header className="secao-cab">
          <h2>Como os números chegam aqui</h2>
          <p>Quatro passos, sempre os mesmos, para todos os números do painel.</p>
        </header>
        <ol className="passos">
          {PASSOS.map((s, k) => <li key={s.titulo}><span className="passo-n">{k + 1}</span><h3>{s.titulo}</h3><p>{s.texto}</p></li>)}
        </ol>
        <p className="secao-mais"><Link to="/metodologia">Ver todas as fontes e regras</Link></p>
      </section>

      <section className="faixa-servidor">
        <div className="faixa-in">
          <div>
            <h2>Trabalha na Prefeitura de Penedo?</h2>
            <p>O painel das secretarias junta estes números aos dados internos de cada área, ao mapa por bairro e povoado e ao lançamento de dados. O acesso é liberado pela administração.</p>
          </div>
          <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-ocre">{profile?.ativo ? "Abrir o painel interno" : "Entrar no painel interno"}</Link>
        </div>
      </section>
    </LayoutPublico>
  );
}

const CONTAS: [Sev, string, string][] = [
  ["alerta", "alertas", "20% ou mais pior que Alagoas"], ["piora", "pioras", "piorou 10% ou mais em três períodos"], ["atencao", "pontos de atenção", "de 10% a 20% pior que Alagoas"],
  ["melhora", "melhoras", "avançou 10% ou mais em três períodos"], ["forte", "pontos fortes", "10% ou mais melhor que Alagoas"],
];

function Leitura({ p }: { p: Painel }) {
  const [todas, setTodas] = useState(false);
  const ix = indice(p);
  const validas = p.leituras.filter(l => ix[l.i]);
  const conta = (s: Sev) => validas.filter(l => l.sev === s).length;
  const ruins = ordenar(p, validas.filter(l => SEV[l.sev].tom === "ruim"), !todas), boas = ordenar(p, validas.filter(l => SEV[l.sev].tom === "bom"), !todas);
  const n = todas ? 99 : 5;
  const total = validas.length || 1;
  return (
    <>
      <div className="balanco">
        <p className="balanco-frase">
          De {validas.length} leituras, <b className="tom-ruim">{ruins.length} pedem atenção</b> e <b className="tom-bom">{boas.length} vão bem</b>.
        </p>
        <div className="balanco-barra" role="img" aria-label={CONTAS.map(([s, rot]) => `${conta(s)} ${rot}`).join(", ")}>
          {CONTAS.filter(([s]) => conta(s) > 0).map(([s]) => <i key={s} className={`seg-${s}`} style={{ flexGrow: conta(s) / total }} />)}
        </div>
        <ul className="balanco-leg">
          {CONTAS.filter(([s]) => conta(s) > 0).map(([s, rot, ex]) => (
            <li key={s} className={`seg-${s}`}><i aria-hidden /><b>{conta(s)}</b><span>{rot}<small>{ex}</small></span></li>
          ))}
        </ul>
      </div>
      <div className="leituras">
        <div>
          <h3 className="leit-cab"><Icone n="alerta" t={20} /> O que pede atenção <span>{ruins.length}</span></h3>
          <ul className="lista-leit">{ruins.slice(0, n).map(l => <ItemLeitura key={l.id} p={p} i={ix[l.i]} l={l} />)}</ul>
        </div>
        <div>
          <h3 className="leit-cab bom"><Icone n="ok" t={20} /> O que vai bem <span>{boas.length}</span></h3>
          <ul className="lista-leit">{boas.slice(0, n).map(l => <ItemLeitura key={l.id} p={p} i={ix[l.i]} l={l} />)}</ul>
        </div>
      </div>
      {(ruins.length > 5 || boas.length > 5) && (
        <p className="secao-mais"><button type="button" className="btn btn-sec" onClick={() => setTodas(!todas)}>{todas ? "Mostrar menos" : `Ver todas as ${validas.length} leituras`}</button></p>
      )}
    </>
  );
}

function CartaoAssunto({ p, id }: { p: Painel | null; id: string }) {
  const a = ASSUNTOS.find(x => x.id === id)!;
  const ix = p ? indice(p) : null;
  const lei = p ? p.leituras.filter(l => ix![l.i]?.assunto === a.id) : [];
  const ruins = lei.filter(l => SEV[l.sev].tom === "ruim").length, boas = lei.filter(l => SEV[l.sev].tom === "bom").length;
  const n = p ? p.indicadores.filter(i => i.assunto === a.id).length : 0;
  return (
    <Link to={`/dados/${a.id}`} className="cartao-assunto" style={{ ["--cor" as string]: a.cor }}>
      <span className="ca-topo"><span className="ca-ic"><Icone n={a.icone} t={24} /></span><span className="ca-nome">{a.nome}</span><Icone n="seta" t={18} /></span>
      <span className="ca-frase">{a.frase}</span>
      <span className="ca-nums">
        {ix && a.destaques.slice(0, 3).map(d => ix[d]).filter(Boolean).map(i => {
          const v = valorTela(i, valorRef(i));
          // unidade curta quando o número sozinho engana (R$ 1,16 é bilhão; 1,6 é salário mínimo)
          const un = /bilh/.test(v.u) ? " bi" : /milh/.test(v.u) ? " mi" : i.un === "salários mínimos" ? " sal. mín." : "";
          return <span key={i.id}><small>{i.curto || i.nome}</small><b>{v.v}{un}</b></span>;
        })}
      </span>
      <span className="ca-pe">
        {p && <span>{n} indicadores</span>}
        {ruins > 0 && <span className="chip tom-ruim"><Icone n="alerta" t={14} /> {ruins} pede{ruins > 1 ? "m" : ""} atenção</span>}
        {boas > 0 && <span className="chip tom-bom"><Icone n="ok" t={14} /> {boas} {boas > 1 ? "vão" : "vai"} bem</span>}
      </span>
    </Link>
  );
}
