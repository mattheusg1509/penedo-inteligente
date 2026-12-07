import { useEffect, useState } from "react";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { supabase, Indicador, Territorio } from "../lib/supabase"; import { pearson } from "../lib/geo";
async function ultimos(id: number) {
  const { data } = await supabase.from("observacoes").select("territorio_id,valor,periodo").eq("indicador_id", id).not("territorio_id", "is", null).order("periodo");
  const m = new Map<number, number>(); (data ?? []).forEach((o: any) => m.set(o.territorio_id, o.valor)); return m;
}
export default function Cruzamento() {
  const [inds, setInds] = useState<Indicador[]>([]); const [ters, setTers] = useState<Territorio[]>([]); const [a, setA] = useState(""); const [b, setB] = useState("");
  const [pts, setPts] = useState<{ x: number; y: number; nome: string }[]>([]);
  useEffect(() => {
    supabase.from("indicadores").select("*").order("nome").then(({ data }) => setInds((data ?? []) as Indicador[]));
    supabase.from("territorios").select("*").then(({ data }) => setTers((data ?? []) as Territorio[]));
  }, []);
  useEffect(() => {
    if (!a || !b) { setPts([]); return; }
    Promise.all([ultimos(Number(a)), ultimos(Number(b))]).then(([ma, mb]) => {
      setPts([...ma.keys()].filter(k => mb.has(k)).map(k => ({ x: ma.get(k)!, y: mb.get(k)!, nome: ters.find(t => t.id === k)?.nome ?? String(k) })));
    });
  }, [a, b, ters]);
  const r = pts.length >= 3 ? pearson(pts.map(p => p.x), pts.map(p => p.y)) : null;
  const na = inds.find(i => i.id === Number(a))?.nome, nb = inds.find(i => i.id === Number(b))?.nome;
  const opt = <>{<option value="">Escolha…</option>}{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</>;
  return (
    <>
      <h1>Cruzamento de Dados</h1>
      <div className="card"><select value={a} onChange={e => setA(e.target.value)}>{opt}</select><select value={b} onChange={e => setB(e.target.value)}>{opt}</select></div>
      {pts.length > 0 && <div className="card" style={{ height: 320 }}><ResponsiveContainer><ScatterChart><CartesianGrid stroke="#1b3470" />
        <XAxis type="number" dataKey="x" name={na} stroke="#8fa3cf" /><YAxis type="number" dataKey="y" name={nb} stroke="#8fa3cf" /><Tooltip cursor={{ strokeDasharray: "3 3" }} /><Scatter data={pts} fill="#2f8bff" /></ScatterChart></ResponsiveContainer></div>}
      {a && b && <div className="card">
        {r === null ? <p>Dados insuficientes: são necessários ao menos 3 territórios com os dois indicadores.</p> :
          <><p>Correlação de Pearson: <b>{r.toFixed(2)}</b> ({Math.abs(r) > 0.7 ? "forte" : Math.abs(r) > 0.4 ? "moderada" : "fraca"}, {r >= 0 ? "positiva" : "negativa"}) entre {pts.length} territórios.</p>
          <p className="mt">Atenção: correlação não implica causalidade. Com poucos territórios, use apenas para levantar hipóteses a verificar.</p></>}
      </div>}
    </>
  );
}
