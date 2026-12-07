import { useEffect, useMemo, useState } from "react";
import { supabase, Indicador, Territorio } from "../lib/supabase"; import { projector, rings } from "../lib/geo";
interface T extends Territorio { latitude: number | null; longitude: number | null }
const W = 560, H = 440;
export default function Mapa() {
  const [geo, setGeo] = useState<any>(null); const [ters, setTers] = useState<T[]>([]); const [inds, setInds] = useState<Indicador[]>([]);
  const [sel, setSel] = useState<number | null>(null); const [vals, setVals] = useState<Record<number, number>>({}); const [pick, setPick] = useState<T | null>(null);
  useEffect(() => {
    supabase.from("geometrias").select("geojson").eq("codigo_ibge", "2706703").maybeSingle().then(({ data }) => setGeo(data?.geojson ?? null));
    supabase.from("territorios").select("*").eq("ativo", true).then(({ data }) => setTers(((data ?? []) as T[]).filter(t => t.tipo !== "municipio")));
    supabase.from("indicadores").select("*").order("nome").then(({ data }) => { const d = (data ?? []) as Indicador[]; setInds(d); if (d[0]) setSel(d[0].id); });
  }, []);
  useEffect(() => {
    if (!sel) return;
    supabase.from("observacoes").select("territorio_id,valor,periodo").eq("indicador_id", sel).not("territorio_id", "is", null).order("periodo")
      .then(({ data }) => { const m: Record<number, number> = {}; (data ?? []).forEach((o: any) => { m[o.territorio_id] = o.valor; }); setVals(m); });
  }, [sel]);
  const rs = useMemo(() => rings(geo), [geo]); const proj = useMemo(() => (rs.length ? projector(rs, W, H) : null), [rs]);
  const max = Math.max(1, ...Object.values(vals));
  return (
    <>
      <h1>Inteligência Territorial</h1>
      <select value={sel ?? ""} onChange={e => setSel(Number(e.target.value))}>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</select>
      <div className="card">
        {!proj ? <p className="mt">Contorno do município ainda não coletado. Execute o coletor do IBGE.</p> :
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ background: "#071433", borderRadius: 8 }}>
            {rs.map((r, i) => <path key={i} d={r.map((p, j) => { const [x, y] = proj(p[0], p[1]); return (j ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }).join("") + "Z"} fill="#0e2350" stroke="#2f8bff" strokeWidth={1.5} />)}
            {ters.filter(t => t.latitude != null && t.longitude != null).map(t => { const [x, y] = proj(Number(t.longitude), Number(t.latitude)); const v = vals[t.id];
              return <g key={t.id} style={{ cursor: "pointer" }} onClick={() => setPick(t)}>
                <circle cx={x} cy={y} r={v ? 6 + 22 * (v / max) : 5} fill="#ffc233" opacity={0.55} stroke="#fff" /><text x={x} y={y - 12} fontSize="10" fill="#e8eefc" textAnchor="middle">{t.nome}</text></g>; })}
          </svg>}
        <p className="mt">Contorno: malha municipal do IBGE. Pontos: territórios cadastrados com latitude/longitude (aproximados, sem limites oficiais de bairros).</p>
      </div>
      {pick && <div className="card"><b>{pick.nome}</b> ({pick.tipo})<span className="mt">Valor do indicador: {vals[pick.id]?.toLocaleString("pt-BR") ?? "sem dado"}</span></div>}
    </>
  );
}
