import { useEffect, useMemo, useState } from "react";
import { supabase, Indicador, Territorio } from "../lib/supabase";
import { publicos } from "../data/catalogo";
import { fmt } from "../lib/formato";
import Contorno from "../components/Contorno";
import { Barra, CabecalhoPagina, Reveal } from "../components/ui";

interface T extends Territorio { latitude: number | null; longitude: number | null }

export default function Mapa() {
  const [geoDb, setGeoDb] = useState<unknown>(null); const [ters, setTers] = useState<T[]>([]); const [inds, setInds] = useState<Indicador[]>([]);
  const [sel, setSel] = useState<number | null>(null); const [vals, setVals] = useState<Record<number, number>>({}); const [pick, setPick] = useState<T | null>(null);
  useEffect(() => {
    supabase.from("geometrias").select("geojson").eq("codigo_ibge", "2706703").maybeSingle().then(({ data }) => setGeoDb(data?.geojson ?? null));
    supabase.from("territorios").select("*").eq("ativo", true).then(({ data }) => setTers(((data ?? []) as T[]).filter(t => t.tipo !== "municipio")));
    supabase.from("indicadores").select("*").order("nome").then(({ data }) => { const d = (data ?? []) as Indicador[]; setInds(d); if (d[0]) setSel(d[0].id); });
  }, []);
  useEffect(() => {
    if (!sel) return;
    supabase.from("observacoes").select("territorio_id,valor,periodo").eq("indicador_id", sel).not("territorio_id", "is", null).order("periodo")
      .then(({ data }) => { const m: Record<number, number> = {}; (data ?? []).forEach((o: any) => { m[o.territorio_id] = Number(o.valor); }); setVals(m); });
  }, [sel]);

  const geo = geoDb ?? publicos.malha; // contorno do banco; se ainda não coletado, o da coleta pública (mesma fonte: IBGE Malhas)
  const max = Math.max(1, ...Object.values(vals));
  const ind = inds.find(i => i.id === sel);
  const comCoord = ters.filter(t => t.latitude != null && t.longitude != null);
  const ranking = useMemo(() => ters.filter(t => vals[t.id] != null).sort((a, b) => vals[b.id] - vals[a.id]), [ters, vals]);

  return (
    <>
      <CabecalhoPagina titulo="Território" sub="Bairros e povoados sobre o contorno oficial do município. O tamanho do ponto acompanha o valor do indicador escolhido."
        acoes={<label className="campo-inline">Indicador<select value={sel ?? ""} onChange={e => { setSel(Number(e.target.value)); setPick(null); }}>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>} />
      <div className="duas-col">
        <Reveal className="cartao mapa-cartao">
          {geo ? <Contorno geo={geo} w={600} h={470} pontos={comCoord.map(t => ({
            id: t.id, lon: Number(t.longitude), lat: Number(t.latitude), r: vals[t.id] != null ? 5 + 18 * (vals[t.id] / max) : 4,
            rotulo: vals[t.id] != null || pick?.id === t.id ? t.nome : undefined, ativo: pick?.id === t.id, onClick: () => setPick(t),
          }))} /> : <p className="vazio">Contorno do município indisponível.</p>}
          <p className="nota">Contorno: IBGE Malhas Territoriais. Pontos: territórios cadastrados com latitude e longitude aproximadas, sem limites oficiais de bairro. {ters.length - comCoord.length > 0 && `${ters.length - comCoord.length} territórios ainda sem coordenada.`}</p>
        </Reveal>
        <div className="col-lateral">
          {pick && (
            <Reveal className="cartao destaque-ter">
              <span className="kpi-area">{pick.tipo}</span><h2>{pick.nome}</h2>
              <b className="detalhe-valor">{vals[pick.id] != null ? fmt(vals[pick.id], "auto") : "—"} <small>{vals[pick.id] != null ? ind?.unidade : "sem dado"}</small></b>
            </Reveal>
          )}
          <Reveal className="cartao">
            <h3 className="h-cartao">Ranking por território</h3>
            {ranking.length === 0 ? <p className="vazio">Nenhum território com dado para “{ind?.nome}”. Os valores por bairro ou povoado entram em “Lançar dados”.</p> : (
              <ol className="ranking">
                {ranking.map(t => (
                  <li key={t.id}><button className={pick?.id === t.id ? "on" : ""} onClick={() => setPick(t)}>
                    <span>{t.nome}</span><em>{fmt(vals[t.id], "auto")}</em><Barra pct={(vals[t.id] / max) * 100} rotulo={`${t.nome}: ${fmt(vals[t.id], "auto")}`} />
                  </button></li>
                ))}
              </ol>
            )}
          </Reveal>
        </div>
      </div>
    </>
  );
}
