// Página inicial pública: o painel de Penedo.
// 1) retrato da cidade  2) leitura em um minuto (o que pede atenção / o que vai bem, por regra)
// 3) os seis assuntos  4) números de destaque  5) como funciona. Todo número traz período e fonte.
import { useState } from "react";
import { Link } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import Contorno from "../components/Contorno";
import ScrollStepper from "../components/ScrollStepper";
import { CartaoKpi, Esqueleto, ItemLeitura } from "../components/Kpi";
import { publicos } from "../data/catalogo";
import { ASSUNTOS } from "../data/assuntos";
import { indice, ordenar, Painel, SEV, Sev, usePainel, valorRef, valorTela } from "../lib/painel";
import { dataBR } from "../lib/formato";
import { CountUp, Icone, PulseDot, Reveal } from "../components/ui";
import { useAuth } from "../auth";

const PASSOS = [
  { titulo: "Buscamos os números nos sistemas oficiais", texto: "Programas visitam o DATASUS, o IBGE, o INEP, o Ministério do Desenvolvimento Social, o Fundo Nacional de Saúde, o Tesouro e outras fontes públicas. Ninguém digita número à mão." },
  { titulo: "Conferimos e comparamos", texto: "Cada número de Penedo é posto ao lado de Alagoas, do Brasil, dos municípios vizinhos e dos 102 municípios do estado, sempre no mesmo período." },
  { titulo: "Regras escritas apontam o que olhar", texto: "Se Penedo está 20% ou mais pior que Alagoas, vira alerta; 10% melhor, ponto forte. Ano incompleto não entra na comparação. Nenhuma leitura é opinião." },
  { titulo: "Mostramos de onde veio", texto: "Embaixo de cada número fica a fonte, o período e se o dado ainda é provisório. Qualquer pessoa pode conferir no site original." },
];
const DESTAQUES = ["pop.total", "sim.tmi_3a", "ideb.ai", "mds.pct_cad", "san.pct_esgoto_adequado", "econ.pib_per_capita", "sinasc.pct_prenatal_7mais", "cnes.vinculos_medicos_sus_por_mil_hab"];

export default function Vitrine() {
  const { profile } = useAuth();
  const { p } = usePainel();
  return (
    <LayoutPublico>
      <section className="inicio">
        <div className="inicio-fundo" aria-hidden />
        <div>
          <Reveal><p className="etiqueta"><PulseDot /> Dados oficiais · atualizados em {dataBR(p?.observatorio_em ?? publicos.coletado_em)}</p></Reveal>
          <Reveal delay={80}><h1>Penedo em <em>números</em>.</h1></Reveal>
          <Reveal delay={160}><p className="lead">
            Saúde, educação, assistência social, trabalho, saneamento e população: {p ? <><b>{p.indicadores.length} indicadores</b> de <b>{Object.keys(p.fontes).length} fontes oficiais</b></> : "Centenas de indicadores de fontes oficiais"}, comparados com Alagoas, com o Brasil e com os 102 municípios do estado. Clique em qualquer número para ver a história dele.
          </p></Reveal>
          <Reveal delay={240} className="inicio-ctas">
            <Link to="/dados/saude" className="btn btn-pri brilho">Abrir o painel <Icone n="seta" t={18} /></Link>
            <Link to="/indicadores" className="btn btn-sec"><Icone n="busca" t={18} /> Procurar um número</Link>
          </Reveal>
        </div>
        <Reveal delay={120}>
          <div className="retrato">
            <div className="retrato-cab"><b>Penedo · Alagoas</b><span>{p?.municipio.rs ?? "6ª Região de Saúde"}</span></div>
            <Contorno geo={publicos.malha} w={520} h={330} />
            <Fatos p={p} />
          </div>
        </Reveal>
      </section>

      <section className="secao" id="leitura">
        <Reveal className="secao-cab">
          <h2>Leitura em um minuto</h2>
          <p>O que as regras encontraram ao comparar Penedo com a média de Alagoas e com o próprio passado.</p>
        </Reveal>
        {p ? <Leitura p={p} /> : <Esqueleto n={4} />}
      </section>

      <section className="secao" id="assuntos">
        <Reveal className="secao-cab">
          <h2>Escolha um assunto</h2>
          <p>Cada assunto abre um painel com os principais números, gráficos e a comparação com os vizinhos.</p>
        </Reveal>
        <div className="grade-assuntos">
          {ASSUNTOS.map((a, k) => <Reveal key={a.id} delay={k * 60}><CartaoAssunto p={p} id={a.id} /></Reveal>)}
        </div>
      </section>

      <section className="secao">
        <Reveal className="secao-cab">
          <h2>Números que contam a história da cidade</h2>
          <p>Um de cada assunto. A seta compara com a média de Alagoas no mesmo período.</p>
        </Reveal>
        {p ? <div className="grade-kpi">{DESTAQUES.map(id => indice(p)[id]).filter(Boolean).map(i => <CartaoKpi key={i.id} p={p} i={i} destaque />)}</div> : <Esqueleto n={8} />}
      </section>

      <section id="como-funciona" className="secao">
        <Reveal className="secao-cab">
          <h2>Como os números chegam aqui</h2>
          <p>Quatro passos, sempre os mesmos, para todos os números do painel.</p>
        </Reveal>
        <ScrollStepper passos={PASSOS} />
        <Reveal className="cta-final" style={{ marginTop: 28 }}>
          <div>
            <h3>Trabalha na Prefeitura de Penedo?</h3>
            <p>O painel das secretarias junta estes números aos dados internos de cada área, ao mapa por bairro e povoado e ao lançamento de dados. O acesso é liberado pela administração.</p>
          </div>
          <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-pri brilho">{profile?.ativo ? "Abrir o painel" : "Entrar no painel"} <Icone n="seta" t={16} /></Link>
        </Reveal>
      </section>
    </LayoutPublico>
  );
}

function Fatos({ p }: { p: Painel | null }) {
  const ix = p ? indice(p) : null;
  const pop = ix ? valorRef(ix["pop.total"]) : null, km = ix ? valorRef(ix["terr.area_km2"]) : null;
  return (
    <div className="fatos">
      <div className="fato"><b>{pop ? <CountUp valor={pop} formato="int" /> : "—"}</b><span>moradores (2026)</span></div>
      <div className="fato"><b>{km ? <CountUp valor={km} formato="dec1" /> : "—"}</b><span>km² de área</span></div>
      <div className="fato"><b>{p ? <CountUp valor={p.indicadores.length} formato="int" /> : "—"}</b><span>indicadores no painel</span></div>
    </div>
  );
}

function Leitura({ p }: { p: Painel }) {
  const [todas, setTodas] = useState(false);
  const ix = indice(p);
  const conta = (s: Sev) => p.leituras.filter(l => l.sev === s).length;
  const ruins = ordenar(p, p.leituras.filter(l => SEV[l.sev].tom === "ruim"), !todas), boas = ordenar(p, p.leituras.filter(l => SEV[l.sev].tom === "bom"), !todas);
  const n = todas ? 99 : 6;
  return (
    <>
      <div className="contas">
        {([["alerta", "alertas", "20% ou mais pior que Alagoas"], ["atencao", "pontos de atenção", "de 10% a 20% pior que Alagoas"],
          ["forte", "pontos fortes", "10% ou mais melhor que Alagoas"], ["melhora", "melhoras", "avançou 10% ou mais em três períodos"]] as const).map(([s, rot, ex]) => (
          <div key={s} className={`conta tom-${SEV[s].tom} conta-${s}`}><b><CountUp valor={conta(s)} formato="int" /></b><span>{rot}</span><small>{ex}</small></div>
        ))}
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
      {(ruins.length > 6 || boas.length > 6) && (
        <p className="centro"><button type="button" className="btn btn-sec" onClick={() => setTodas(!todas)}>{todas ? "Mostrar menos" : `Ver todas as ${p.leituras.length} leituras`}</button></p>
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
      <span className="ca-ic"><Icone n={a.icone} t={26} /></span>
      <span className="ca-nome">{a.nome}</span>
      <span className="ca-frase">{a.frase}</span>
      <span className="ca-nums">
        {ix && a.destaques.slice(0, 3).map(d => ix[d]).filter(Boolean).map(i => {
          const v = valorTela(i, valorRef(i));
          return <span key={i.id}><b>{v.v}</b><small>{i.curto || i.nome}</small></span>;
        })}
      </span>
      <span className="ca-pe">
        {p && <span>{n} indicadores</span>}
        {ruins > 0 && <span className="chip tom-ruim"><Icone n="alerta" t={14} /> {ruins} pede{ruins > 1 ? "m" : ""} atenção</span>}
        {boas > 0 && <span className="chip tom-bom"><Icone n="ok" t={14} /> {boas} vai bem</span>}
        <span className="ca-ir">Abrir <Icone n="seta" t={16} /></span>
      </span>
    </Link>
  );
}
