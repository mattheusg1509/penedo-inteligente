import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase, Indicador } from "../lib/supabase";
import { useAuth } from "../auth";
import { SeloId, publicos } from "../data/catalogo";
import { fmt, periodoCurto } from "../lib/formato";
import { CabecalhoPagina, CartaoIndicador, Reveal, Selo, Sparkline, Spot } from "../components/ui";

interface Obs { indicador_id: number; periodo: string; valor: number; origem: string; atualizado_em: string }
export const seloDaOrigem = (o: string): SeloId => (o === "manual" ? "registro" : o === "outro" ? "terceiros" : "oficial");
const ORIGEM: Record<string, string> = { manual: "Secretaria", ibge: "IBGE", datasus: "DataSUS", mds: "MDS", outro: "Outra fonte" };
const AREA_NOME: Record<string, string> = { demografia: "Demografia", saude: "Saúde", social: "Assistência social", educacao: "Educação", ambiente: "Meio ambiente" };

export default function Painel() {
  const { profile } = useAuth();
  const [inds, setInds] = useState<Indicador[]>([]);
  const [obs, setObs] = useState<Obs[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("indicadores").select("*").order("nome"),
      supabase.from("observacoes").select("indicador_id,periodo,valor,origem,atualizado_em").is("territorio_id", null).order("periodo"),
    ]).then(([a, b]) => {
      const d = (a.data ?? []) as Indicador[]; setInds(d); setObs((b.data ?? []) as Obs[]);
      if (d[0]) setSel(d[0].id); setCarregando(false);
    });
  }, []);

  const porInd = useMemo(() => {
    const m = new Map<number, Obs[]>();
    obs.forEach(o => { const l = m.get(o.indicador_id) ?? []; l.push(o); m.set(o.indicador_id, l); });
    return m;
  }, [obs]);

  const ind = inds.find(i => i.id === sel);
  const serie = (sel && porInd.get(sel)) || [];
  const ultimo = serie[serie.length - 1];
  const comDado = inds.filter(i => porInd.has(i.id)).length;

  return (
    <>
      <CabecalhoPagina titulo="Painel" sub={<>Olá, {profile?.nome?.split(" ")[0] ?? "servidor"}. {carregando ? "Carregando indicadores…" : <>{comDado} de {inds.length} indicadores com dado no seu acesso, no recorte do município inteiro.</>}</>} />

      <div className="grade-kpi">
        {inds.map((i, k) => {
          const s = porInd.get(i.id) ?? []; const u = s[s.length - 1];
          return (
            <Reveal key={i.id} delay={(k % 4) * 60}>
              <Spot as="button" className={`kpi${sel === i.id ? " on" : ""}`} onClick={() => setSel(i.id)} aria-pressed={sel === i.id}>
                <span className="kpi-area">{AREA_NOME[i.area] ?? i.area}</span>
                <span className="kpi-nome">{i.nome}</span>
                <b className="kpi-valor">{u ? fmt(Number(u.valor), "auto") : "—"} <small>{u ? i.unidade : ""}</small></b>
                <span className="kpi-pe">{u ? <><Selo id={seloDaOrigem(u.origem)} /> {periodoCurto(u.periodo)}</> : "sem dado lançado ou coletado"}</span>
                {s.length > 1 && <Sparkline serie={s.slice(-12).map(o => [o.periodo, Number(o.valor)])} altura={28} />}
              </Spot>
            </Reveal>
          );
        })}
      </div>

      {ind && (
        <Reveal as="section" className="cartao detalhe">
          <header className="detalhe-cab">
            <div><span className="kpi-area">{AREA_NOME[ind.area] ?? ind.area}</span><h2>{ind.nome}</h2></div>
            {ultimo && <div className="detalhe-num"><b>{fmt(Number(ultimo.valor), "auto")}</b><span>{ind.unidade} · {periodoCurto(ultimo.periodo)} · origem {ORIGEM[ultimo.origem] ?? ultimo.origem}</span></div>}
          </header>
          {serie.length > 0 ? (
            <div className="grafico">
              <ResponsiveContainer>
                <AreaChart data={serie.map(o => ({ ...o, valor: Number(o.valor) }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3D8BFF" stopOpacity={0.45} /><stop offset="1" stopColor="#3D8BFF" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#1C3457" vertical={false} />
                  <XAxis dataKey="periodo" tickFormatter={periodoCurto} stroke="#9DB0CC" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis stroke="#9DB0CC" tickLine={false} axisLine={false} fontSize={12} width={56} tickFormatter={(v: number) => fmt(v, "auto")} />
                  <Tooltip contentStyle={{ background: "#0B1A30", border: "1px solid #1C3457", borderRadius: 10, color: "#EAF0FA" }}
                    labelFormatter={(l: string) => periodoCurto(l)} formatter={(v: number) => [`${fmt(v, "auto")} ${ind.unidade ?? ""}`, "Valor"]} />
                  <Area dataKey="valor" stroke="#7FB2FF" strokeWidth={2} fill="url(#ga)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="vazio">Sem dados para este indicador (ou fora do seu acesso). Use “Lançar dados” ou aguarde os coletores.</p>}
          {serie.length > 0 && (
            <div className="tabela-wrap">
              <table className="tabela compacta">
                <thead><tr><th>Período</th><th>Valor</th><th>Origem</th><th>Atualizado em</th></tr></thead>
                <tbody>{[...serie].reverse().slice(0, 6).map(o => (
                  <tr key={o.periodo + o.origem}><td>{periodoCurto(o.periodo)}</td><td className="num">{fmt(Number(o.valor), "auto")}</td>
                    <td><Selo id={seloDaOrigem(o.origem)} /> {ORIGEM[o.origem] ?? o.origem}</td><td>{new Date(o.atualizado_em).toLocaleDateString("pt-BR")}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Reveal>
      )}

      <section className="bloco-publico">
        <div className="cab-secao"><h2>Retrato público de Penedo</h2><Link to="/metodologia">Fontes e método →</Link></div>
        <div className="grade-ind">
          {["pop_estimada", "pib_pc", "ideb_ai", "mort_infantil", "receitas", "dengue"].map(id => publicos.indicadores.find(i => i.id === id)).filter(Boolean)
            .map((i, k) => <CartaoIndicador key={i!.id} ind={i!} delay={(k % 3) * 80} />)}
        </div>
      </section>
    </>
  );
}
