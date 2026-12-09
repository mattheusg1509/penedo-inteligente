import { useEffect, useState } from "react";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { supabase, Indicador, Territorio } from "../lib/supabase";
import { pearson } from "../lib/geo";
import { fmt } from "../lib/formato";
import { CabecalhoPagina, Reveal } from "../components/ui";

async function ultimos(id: number) {
  const { data } = await supabase.from("observacoes").select("territorio_id,valor,periodo").eq("indicador_id", id).not("territorio_id", "is", null).order("periodo");
  const m = new Map<number, number>(); (data ?? []).forEach((o: any) => m.set(o.territorio_id, Number(o.valor))); return m;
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
  const forca = r === null ? "" : Math.abs(r) > 0.7 ? "forte" : Math.abs(r) > 0.4 ? "moderada" : "fraca";
  const opt = <><option value="">Escolha um indicador…</option>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</>;

  return (
    <>
      <CabecalhoPagina titulo="Cruzamento de dados" sub="Compare dois indicadores pelos mesmos territórios, usando o último valor de cada um." />
      <Reveal className="cartao seletores">
        <label>Eixo horizontal<select value={a} onChange={e => setA(e.target.value)}>{opt}</select></label>
        <span className="x" aria-hidden>×</span>
        <label>Eixo vertical<select value={b} onChange={e => setB(e.target.value)}>{opt}</select></label>
      </Reveal>
      {a && b && (
        <div className="duas-col">
          <Reveal className="cartao">
            {pts.length > 0 ? (
              <div className="grafico alto">
                <ResponsiveContainer>
                  <ScatterChart margin={{ top: 10, right: 16, bottom: 8, left: 0 }}>
                    <CartesianGrid stroke="#1C3457" />
                    <XAxis type="number" dataKey="x" name={na} stroke="#9DB0CC" fontSize={12} tickFormatter={(v: number) => fmt(v, "auto")} />
                    <YAxis type="number" dataKey="y" name={nb} stroke="#9DB0CC" fontSize={12} width={56} tickFormatter={(v: number) => fmt(v, "auto")} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: "#0B1A30", border: "1px solid #1C3457", borderRadius: 10, color: "#EAF0FA" }}
                      formatter={(v: number) => fmt(v, "auto")} labelFormatter={() => ""} />
                    <Scatter data={pts} fill="#F5B841" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="vazio">Nenhum território tem dado nos dois indicadores.</p>}
          </Reveal>
          <Reveal className="cartao resultado">
            {r === null ? <p className="vazio">Dados insuficientes: são necessários ao menos 3 territórios com os dois indicadores ({pts.length} hoje).</p> : (
              <>
                <span className="kpi-area">Correlação de Pearson</span>
                <b className="detalhe-valor">{r.toFixed(2)}</b>
                <div className="regua-r" aria-label={`Correlação ${r.toFixed(2)} numa régua de -1 a 1`}><i style={{ left: `${((r + 1) / 2) * 100}%` }} /><span>-1</span><span>0</span><span>+1</span></div>
                <p>Relação <b>{forca}</b> e <b>{r >= 0 ? "positiva" : "negativa"}</b> entre {pts.length} territórios.</p>
                <p className="aviso">Correlação não prova causa. Com poucos territórios, use só para levantar hipóteses a verificar.</p>
              </>
            )}
          </Reveal>
        </div>
      )}
    </>
  );
}
