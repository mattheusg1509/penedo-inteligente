import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase, Indicador } from "../lib/supabase";
import { useAuth } from "../auth";
import { Link } from "react-router-dom";
import { SeloId } from "../data/catalogo";
import { fmt, periodoCurto } from "../lib/formato";
import { useCoresGrafico } from "../lib/tema";
import { ItemLeitura } from "../components/Kpi";
import { indice, ordenar, SEV, usePainel } from "../lib/painel";
import { CabecalhoPagina, Icone, Selo, Sparkline } from "../components/ui";

interface Obs { indicador_id: number; periodo: string; valor: number; origem: string; atualizado_em: string }
export const seloDaOrigem = (o: string): SeloId => (o === "manual" ? "registro" : o === "outro" ? "terceiros" : "oficial");
const ORIGEM: Record<string, string> = { manual: "Secretaria", ibge: "IBGE", datasus: "Ministério da Saúde", mds: "Ministério do Desenvolvimento Social", outro: "Outra fonte" };
const AREA_NOME: Record<string, string> = { demografia: "População", saude: "Saúde", social: "Assistência social", educacao: "Educação", ambiente: "Meio ambiente" };

/** Frase simples sobre a evolução: compara o último valor com o anterior e com o primeiro da série. */
function leitura(serie: Obs[], unidade?: string | null) {
  if (serie.length < 2) return null;
  const u = serie[serie.length - 1], a = serie[serie.length - 2], p = serie[0];
  const v = Number(u.valor), va = Number(a.valor), vp = Number(p.valor);
  const pct = (x: number, y: number) => (y === 0 ? null : ((x - y) / Math.abs(y)) * 100);
  const d1 = pct(v, va), d0 = pct(v, vp);
  const txt = (d: number | null) => d === null ? "sem base para comparar" : Math.abs(d) < 0.5 ? "ficou praticamente igual" : d > 0 ? `subiu ${fmt(Math.abs(d), "dec1")}%` : `caiu ${fmt(Math.abs(d), "dec1")}%`;
  return `Em ${periodoCurto(u.periodo)}: ${fmt(v, "auto")} ${unidade ?? ""}. Em relação a ${periodoCurto(a.periodo)}, ${txt(d1)}. Desde ${periodoCurto(p.periodo)}, ${txt(d0)}.`;
}

export default function Painel() {
  const { profile } = useAuth();
  const cores = useCoresGrafico();
  const { p: oficial } = usePainel();
  const [inds, setInds] = useState<Indicador[]>([]);
  const [obs, setObs] = useState<Obs[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [area, setArea] = useState<string>("todas");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("indicadores").select("*").order("nome"),
      supabase.from("observacoes").select("indicador_id,periodo,valor,origem,atualizado_em").is("territorio_id", null).order("periodo"),
    ]).then(([a, b]) => {
      const o = (b.data ?? []) as Obs[], tem = new Set(o.map(x => x.indicador_id));
      // quem já tem dado vem primeiro, e é o que abre selecionado
      const d = ((a.data ?? []) as Indicador[]).sort((x, y) => Number(tem.has(y.id)) - Number(tem.has(x.id)));
      setInds(d); setObs(o);
      if (d[0]) setSel(d[0].id); setCarregando(false);
    });
  }, []);

  const porInd = useMemo(() => {
    const m = new Map<number, Obs[]>();
    obs.forEach(o => { const l = m.get(o.indicador_id) ?? []; l.push(o); m.set(o.indicador_id, l); });
    return m;
  }, [obs]);

  const areas = [...new Set(inds.map(i => i.area))];
  const visiveis = inds.filter(i => area === "todas" || i.area === area);
  const ind = inds.find(i => i.id === sel);
  const serie = (sel && porInd.get(sel)) || [];
  const ultimo = serie[serie.length - 1];
  const comDado = inds.filter(i => porInd.has(i.id)).length;
  const frase = leitura(serie, ind?.unidade);

  const blocoOficial = oficial && (() => {
        const ix = indice(oficial), validas = oficial.leituras.filter(l => ix[l.i]);
        const ruins = ordenar(oficial, validas.filter(l => SEV[l.sev].tom === "ruim"), true), boas = ordenar(oficial, validas.filter(l => SEV[l.sev].tom === "bom"), true);
        return (
          <section className="bloco-publico">
            <div className="cab-secao"><h2>O que os dados oficiais mostram</h2><Link to="/dados/saude">Abrir o painel de dados oficiais</Link></div>
            <div className="leituras">
              <div>
                <h3 className="leit-cab"><Icone n="alerta" t={20} /> Pede atenção <span>{ruins.length}</span></h3>
                <ul className="lista-leit">{ruins.slice(0, 4).map(l => <ItemLeitura key={l.id} p={oficial} i={ix[l.i]} l={l} />)}</ul>
              </div>
              <div>
                <h3 className="leit-cab bom"><Icone n="ok" t={20} /> Vai bem <span>{boas.length}</span></h3>
                <ul className="lista-leit">{boas.slice(0, 4).map(l => <ItemLeitura key={l.id} p={oficial} i={ix[l.i]} l={l} />)}</ul>
              </div>
            </div>
          </section>
        );
  })();

  return (
    <>
      <CabecalhoPagina titulo={`Olá, ${profile?.nome?.split(" ")[0] ?? "servidor"}`}
        sub={carregando ? "Carregando os números…" : <>Aqui estão os números da cidade inteira: os oficiais e os lançados pelas secretarias.</>} />

      {!carregando && comDado === 0 && blocoOficial}

      <div className="cab-secao"><h2>Números das secretarias</h2>{!carregando && <span className="sub">{comDado} de {inds.length} já têm dado</span>}</div>
      <p className="dica-box"><Icone n="info" t={20} /><span>{!carregando && comDado === 0
        ? <><b>Ainda sem lançamentos.</b> Estes são os números que cada secretaria acompanha. Quando alguém registrar um valor em “Lançar dados”, ele aparece aqui com gráfico e histórico.</>
        : <><b>Como usar:</b> escolha uma área, depois clique em um número. O gráfico e a explicação aparecem logo abaixo.</>}</span></p>

      {areas.length > 1 && (
        <div className="filtro-area" role="group" aria-label="Filtrar por área">
          <button aria-pressed={area === "todas"} onClick={() => setArea("todas")}>Todas</button>
          {areas.map(a => <button key={a} aria-pressed={area === a} onClick={() => { setArea(a); const p = inds.find(i => i.area === a); if (p) setSel(p.id); }}>{AREA_NOME[a] ?? a}</button>)}
        </div>
      )}

      <div className="grade-kpi">
        {visiveis.map(i => {
          const s = porInd.get(i.id) ?? []; const u = s[s.length - 1];
          return (
            <button key={i.id} className="kpi entra" onClick={() => setSel(i.id)} aria-pressed={sel === i.id}>
              <span className="kpi-area">{AREA_NOME[i.area] ?? i.area}</span>
              <span className="kpi-nome">{i.nome}</span>
              <b className="kpi-valor">{u ? fmt(Number(u.valor), "auto") : "—"} <small>{u ? i.unidade : ""}</small></b>
              <span className="kpi-pe">{u ? <><Selo id={seloDaOrigem(u.origem)} /> {periodoCurto(u.periodo)}</> : "ainda sem dado"}</span>
              {s.length > 1 && <Sparkline serie={s.slice(-12).map(o => [o.periodo, Number(o.valor)])} altura={28} />}
            </button>
          );
        })}
      </div>

      {ind && (
        <section className="cartao detalhe entra" key={ind.id} aria-live="polite">
          <header className="detalhe-cab">
            <div><span className="kpi-area">{AREA_NOME[ind.area] ?? ind.area}</span><h2>{ind.nome}</h2></div>
            {ultimo && <div className="detalhe-num"><b>{fmt(Number(ultimo.valor), "auto")}</b><span>{ind.unidade} · {periodoCurto(ultimo.periodo)} · veio de: {ORIGEM[ultimo.origem] ?? ultimo.origem}</span></div>}
          </header>
          {frase && <p className="leitura-simples"><Icone n="info" t={20} />{frase}</p>}
          {serie.length > 0 ? (
            <div className="grafico" role="img" aria-label={`Gráfico de ${ind.nome} ao longo do tempo. ${frase ?? ""}`}>
              <ResponsiveContainer>
                <AreaChart data={serie.map(o => ({ ...o, valor: Number(o.valor) }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cores.area} stopOpacity={0.3} /><stop offset="1" stopColor={cores.area} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke={cores.grade} vertical={false} />
                  <XAxis dataKey="periodo" tickFormatter={periodoCurto} stroke={cores.eixo} tickLine={false} axisLine={false} fontSize={13} />
                  <YAxis stroke={cores.eixo} tickLine={false} axisLine={false} fontSize={13} width={60} tickFormatter={(v: number) => fmt(v, "auto")} />
                  <Tooltip contentStyle={{ background: cores.fundoTip, border: `1px solid ${cores.bordaTip}`, borderRadius: 8, color: cores.textoTip }}
                    labelFormatter={(l: string) => periodoCurto(l)} formatter={(v: number) => [`${fmt(v, "auto")} ${ind.unidade ?? ""}`, "Valor"]} />
                  <Area dataKey="valor" stroke={cores.linha} strokeWidth={2} fill="url(#ga)" activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="vazio">Este número ainda não tem dado. A secretaria responsável pode lançar em “Lançar dados”.</p>}
          {serie.length > 0 && (
            <details className="entenda">
              <summary>Ver os números em tabela</summary>
              <div className="tabela-wrap">
                <table className="tabela compacta">
                  <thead><tr><th>Quando</th><th>Valor</th><th>Veio de</th><th>Atualizado em</th></tr></thead>
                  <tbody>{[...serie].reverse().slice(0, 12).map(o => (
                    <tr key={o.periodo + o.origem}><td>{periodoCurto(o.periodo)}</td><td className="num">{fmt(Number(o.valor), "auto")}</td>
                      <td><Selo id={seloDaOrigem(o.origem)} /> {ORIGEM[o.origem] ?? o.origem}</td><td>{new Date(o.atualizado_em).toLocaleDateString("pt-BR")}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </details>
          )}
        </section>
      )}

      {comDado > 0 && blocoOficial}
    </>
  );
}
