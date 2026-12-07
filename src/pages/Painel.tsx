import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase, Indicador } from "../lib/supabase";
interface Obs { periodo: string; valor: number; origem: string; territorio_id: number | null }
export default function Painel() {
  const [inds, setInds] = useState<Indicador[]>([]); const [sel, setSel] = useState<number | null>(null); const [obs, setObs] = useState<Obs[]>([]);
  useEffect(() => { supabase.from("indicadores").select("*").order("nome").then(({ data }) => { const d = (data ?? []) as Indicador[]; setInds(d); if (d[0]) setSel(d[0].id); }); }, []);
  useEffect(() => {
    if (!sel) return;
    supabase.from("observacoes").select("periodo,valor,origem,territorio_id").eq("indicador_id", sel).is("territorio_id", null).order("periodo")
      .then(({ data }) => setObs((data ?? []) as Obs[]));
  }, [sel]);
  const ultimo = obs[obs.length - 1]; const ind = inds.find(i => i.id === sel);
  return (
    <>
      <h1>Painel</h1>
      <select value={sel ?? ""} onChange={e => setSel(Number(e.target.value))}>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</select>
      {ultimo
        ? <div className="card kpi"><span>{ind?.nome} · {ultimo.periodo.slice(0, 7)}</span><b>{ultimo.valor.toLocaleString("pt-BR")} {ind?.unidade}</b><span className="mt">Origem: {ultimo.origem}</span></div>
        : <p className="mt">Sem dados para este indicador (ou fora do seu acesso). Use “Lançar dados” ou aguarde os coletores.</p>}
      {obs.length > 0 && <div className="card" style={{ height: 300 }}><ResponsiveContainer><LineChart data={obs}><CartesianGrid stroke="#1b3470" /><XAxis dataKey="periodo" tickFormatter={(v: string) => v.slice(0, 7)} stroke="#8fa3cf" /><YAxis stroke="#8fa3cf" /><Tooltip /><Line dataKey="valor" stroke="#2f8bff" strokeWidth={2} /></LineChart></ResponsiveContainer></div>}
    </>
  );
}
