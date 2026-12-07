import { FormEvent, useEffect, useState } from "react"; import { useAuth } from "../auth"; import { supabase, Indicador, Territorio } from "../lib/supabase";
export default function Lancamento() {
  const { profile } = useAuth(); const [inds, setInds] = useState<Indicador[]>([]); const [ters, setTers] = useState<Territorio[]>([]);
  const [f, setF] = useState({ indicador: "", territorio: "", periodo: "", valor: "" }); const [msg, setMsg] = useState("");
  useEffect(() => {
    supabase.from("indicadores").select("*").order("nome").then(({ data }) => setInds(((data ?? []) as Indicador[]).filter(i => profile!.role === "admin" || i.secretaria_id === profile!.secretaria_id)));
    supabase.from("territorios").select("*").eq("ativo", true).order("nome").then(({ data }) => setTers((data ?? []) as Territorio[]));
  }, [profile]);
  async function salvar(e: FormEvent) {
    e.preventDefault(); setMsg("");
    const { error } = await supabase.from("observacoes").upsert({
      indicador_id: Number(f.indicador), territorio_id: f.territorio ? Number(f.territorio) : null,
      periodo: f.periodo + "-01", valor: Number(f.valor), origem: "manual", criado_por: profile!.id, atualizado_em: new Date().toISOString(),
    }, { onConflict: "indicador_id,territorio_id,periodo,origem" });
    setMsg(error ? "Erro: " + error.message : "Dado salvo.");
  }
  return (
    <form className="card" onSubmit={salvar} style={{ maxWidth: 480 }}>
      <h1>Lançar dados</h1><p className="mt">Informe apenas dados agregados. Não inclua nomes, CPFs ou endereços.</p>
      <select required value={f.indicador} onChange={e => setF({ ...f, indicador: e.target.value })}><option value="">Indicador…</option>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</select>
      <select value={f.territorio} onChange={e => setF({ ...f, territorio: e.target.value })}><option value="">Município inteiro</option>{ters.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}</select>
      <input type="month" required value={f.periodo} onChange={e => setF({ ...f, periodo: e.target.value })} />
      <input type="number" step="any" required placeholder="Valor" value={f.valor} onChange={e => setF({ ...f, valor: e.target.value })} />
      <button className="primary">Salvar</button>{msg && <p className="mt">{msg}</p>}
    </form>
  );
}
