import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../auth";
import { supabase, Indicador, Territorio } from "../lib/supabase";
import { CabecalhoPagina, Icone, Reveal } from "../components/ui";

export default function Lancamento() {
  const { profile } = useAuth(); const [inds, setInds] = useState<Indicador[]>([]); const [ters, setTers] = useState<Territorio[]>([]);
  const [f, setF] = useState({ indicador: "", territorio: "", periodo: "", valor: "" });
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; txt: string } | null>(null); const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    supabase.from("indicadores").select("*").order("nome").then(({ data }) => setInds(((data ?? []) as Indicador[]).filter(i => profile!.role === "admin" || i.secretaria_id === profile!.secretaria_id)));
    supabase.from("territorios").select("*").eq("ativo", true).order("nome").then(({ data }) => setTers((data ?? []) as Territorio[]));
  }, [profile]);
  async function salvar(e: FormEvent) {
    e.preventDefault(); setMsg(null); setSalvando(true);
    const { error } = await supabase.from("observacoes").upsert({
      indicador_id: Number(f.indicador), territorio_id: f.territorio ? Number(f.territorio) : null,
      periodo: f.periodo + "-01", valor: Number(f.valor), origem: "manual", criado_por: profile!.id, atualizado_em: new Date().toISOString(),
    }, { onConflict: "indicador_id,territorio_id,periodo,origem" });
    setSalvando(false);
    setMsg(error ? { tipo: "erro", txt: "Erro: " + error.message } : { tipo: "ok", txt: "Dado salvo. Ele já aparece no Painel com o selo “Secretaria”." });
  }
  const ind = inds.find(i => i.id === Number(f.indicador));
  return (
    <>
      <CabecalhoPagina titulo="Lançar dados" sub="Registre os números da sua secretaria. Cada lançamento fica com sua autoria na trilha de auditoria." />
      <div className="duas-col">
        <Reveal as="form" className="cartao form-lanc" onSubmit={salvar}>
          <label>Indicador<select required value={f.indicador} onChange={e => setF({ ...f, indicador: e.target.value })}><option value="">Escolha…</option>{inds.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>
          <label>Território<select value={f.territorio} onChange={e => setF({ ...f, territorio: e.target.value })}><option value="">Município inteiro</option>{ters.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></label>
          <div className="linha-2">
            <label>Mês de referência<input type="month" required value={f.periodo} onChange={e => setF({ ...f, periodo: e.target.value })} /></label>
            <label>Valor{ind?.unidade && <small> ({ind.unidade})</small>}<input type="number" step="any" required inputMode="decimal" value={f.valor} onChange={e => setF({ ...f, valor: e.target.value })} /></label>
          </div>
          <button className="btn btn-pri brilho" disabled={salvando}>{salvando ? "Salvando…" : "Salvar lançamento"}</button>
          {msg && <p className={`msg msg-${msg.tipo}`} role="status">{msg.txt}</p>}
        </Reveal>
        <Reveal className="cartao orientacao">
          <span className="ico"><Icone n="info" t={22} /></span>
          <h3>Antes de lançar</h3>
          <ul>
            <li>Informe só <b>dados agregados</b>: totais e taxas. Nunca nomes, CPFs ou endereços.</li>
            <li>Use o <b>mês de referência</b> do dado, não o dia em que está lançando.</li>
            <li>Lançar de novo o mesmo indicador, território e mês <b>substitui</b> o valor anterior.</li>
            <li>Sem o número? Deixe em branco. <b>Não estime</b>: o painel mostra a falta.</li>
          </ul>
        </Reveal>
      </div>
    </>
  );
}
