import { useEffect, useState } from "react";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { supabase, Indicador, Territorio } from "../lib/supabase";
import { pearson } from "../lib/geo";
import { fmt } from "../lib/formato";
import { useCoresGrafico } from "../lib/tema";
import { CabecalhoPagina, Icone, Reveal } from "../components/ui";

async function ultimos(id: number) {
  const { data } = await supabase.from("observacoes").select("territorio_id,valor,periodo").eq("indicador_id", id).not("territorio_id", "is", null).order("periodo");
  const m = new Map<number, number>(); (data ?? []).forEach((o: any) => m.set(o.territorio_id, Number(o.valor))); return m;
}

export default function Cruzamento() {
  const [inds, setInds] = useState<Indicador[]>([]); const [ters, setTers] = useState<Territorio[]>([]); const [a, setA] = useState(""); const [b, setB] = useState("");
  const cores = useCoresGrafico();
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
  const opt = <><option value="">Escolha um número…</option>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</>;

  return (
    <>
      <CabecalhoPagina titulo="Comparar dois números" sub="Veja se, nos bairros e povoados, quando um número sobe o outro também sobe (ou desce). Usa o valor mais recente de cada um." />
      <p className="dica-box"><Icone n="info" t={20} /><span><b>Exemplo:</b> escolha “casos de dengue” e “cobertura de saneamento”. Cada ponto do gráfico é um bairro ou povoado.</span></p>
      <Reveal className="cartao seletores">
        <label>Primeiro número<select value={a} onChange={e => setA(e.target.value)}>{opt}</select></label>
        <span className="x" aria-hidden>com</span>
        <label>Segundo número<select value={b} onChange={e => setB(e.target.value)}>{opt}</select></label>
      </Reveal>
      {a && b && (
        <div className="duas-col">
          <Reveal className="cartao">
            {pts.length > 0 ? (
              <div className="grafico alto">
                <ResponsiveContainer>
                  <ScatterChart margin={{ top: 10, right: 16, bottom: 8, left: 0 }}>
                    <CartesianGrid stroke={cores.grade} />
                    <XAxis type="number" dataKey="x" name={na} stroke={cores.eixo} fontSize={12} tickFormatter={(v: number) => fmt(v, "auto")} />
                    <YAxis type="number" dataKey="y" name={nb} stroke={cores.eixo} fontSize={12} width={56} tickFormatter={(v: number) => fmt(v, "auto")} />
                    <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: cores.fundoTip, border: `1px solid ${cores.bordaTip}`, borderRadius: 10, color: cores.textoTip }}
                      formatter={(v: number) => fmt(v, "auto")} labelFormatter={() => ""} />
                    <Scatter data={pts} fill={cores.linha} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="vazio">Nenhum bairro ou povoado tem dado nos dois números ainda.</p>}
          </Reveal>
          <Reveal className="cartao resultado">
            {r === null ? <p className="vazio">Ainda não dá para comparar: precisa de pelo menos 3 bairros ou povoados com os dois números (hoje são {pts.length}).</p> : (
              <>
                <span className="kpi-area">Resultado</span>
                <p className="veredito">{Math.abs(r) <= 0.4 ? "Os dois números quase não andam juntos." : r > 0 ? `Quando um sobe, o outro costuma subir (ligação ${forca}).` : `Quando um sobe, o outro costuma descer (ligação ${forca}).`}</p>
                <div className="regua-r" aria-label={`Correlação ${r.toFixed(2)} numa régua de -1 a 1`}><i style={{ left: `${((r + 1) / 2) * 100}%` }} /><span>-1</span><span>0</span><span>+1</span></div>
                <p className="nota">Medida de ligação (correlação): {r.toFixed(2)}, numa régua que vai de −1 (andam em sentidos opostos) a +1 (andam juntos). Calculada com {pts.length} bairros e povoados.</p>
                <p className="aviso">Andar junto não quer dizer que um causa o outro. Use para levantar perguntas, não para concluir.</p>
              </>
            )}
          </Reveal>
        </div>
      )}
    </>
  );
}
