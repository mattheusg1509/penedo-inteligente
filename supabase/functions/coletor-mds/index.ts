// Edge Function: coleta dados AGREGADOS municipais do MI Social (MDS/SAGI) para Penedo-AL.
// Deploy: supabase functions deploy coletor-mds --no-verify-jwt
// Uso:  POST ?modo=descobrir  -> lista os campos que a API publica para Penedo (use para preencher mds_mapeamento)
//       POST ?modo=coletar    -> grava em observacoes os campos mapeados em mds_mapeamento
// Cabeçalho obrigatório: x-cron-secret
// ATENÇÃO: baseado na descrição pública do MI Social (Solr, 1 documento por município/mês, código IBGE de 6 dígitos).
// Consulta no formato Solr documentado (GET). Se a resposta não for JSON, o erro mostra o início do texto recebido.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ENDPOINT = Deno.env.get("MDS_ENDPOINT") ?? "https://aplicacoes.mds.gov.br/sagi/servicos/misocial";
const COD6 = "270670"; // Penedo-AL, 6 primeiros dígitos de 2706703
const IDENT = new Set(["codigo_ibge", "municipio", "anomes_s", "regiao", "id", "_version_"]);

async function consultar(params: Record<string, string>) {
  // Formato documentado do MI Social (Solr): GET com q, fq (repetido), fl, rows, sort e wt=json
  const u = new URL(ENDPOINT);
  u.searchParams.set("q", "*");
  u.searchParams.append("fq", "tipo_s:mes_mu");          // documentos município x mês
  u.searchParams.append("fq", `codigo_ibge:${COD6}`);    // Penedo-AL
  u.searchParams.set("wt", "json");
  u.searchParams.set("sort", "anomes_s asc");
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { accept: "application/json", "user-agent": "penedo-inteligente/0.1" } });
  const txt = await r.text();
  let j: any;
  try { j = JSON.parse(txt); } catch { throw new Error(`MI Social não devolveu JSON (HTTP ${r.status}, ${r.headers.get("content-type")}): ${txt.slice(0, 200).replace(/\s+/g, " ")}`); }
  if (!r.ok) throw new Error(`MI Social: HTTP ${r.status}`);
  return (j?.response?.docs ?? []) as Record<string, unknown>[];
}
const periodo = (anomes: unknown) => { const d = String(anomes).replace(/\D/g, ""); return d.length >= 6 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-01` : null; };

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("Não autorizado", { status: 401 });
  const modo = new URL(req.url).searchParams.get("modo") ?? "coletar";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    if (modo === "descobrir") {
      const docs = await consultar({ rows: "500" });
      const campos = new Map<string, string>();
      docs.forEach(d => Object.entries(d).forEach(([k, v]) => { if (!IDENT.has(k) && !campos.has(k)) campos.set(k, String(v)); }));
      return Response.json({ documentos: docs.length, campos: [...campos.entries()].map(([campo, exemplo]) => ({ campo, exemplo })) });
    }
    const { data: fonte } = await db.from("fontes").select("id").eq("origem", "mds").limit(1).single();
    const { data: imp } = await db.from("importacoes").insert({ fonte_id: fonte?.id, origem: "mds" }).select("id").single();
    try {
      const { data: map } = await db.from("mds_mapeamento").select("*").eq("ativo", true);
      if (!map?.length) throw new Error("mds_mapeamento vazio: rode ?modo=descobrir e mapeie os campos");
      const { data: inds } = await db.from("indicadores").select("id,codigo").in("codigo", map.map(m => m.indicador_codigo));
      const docs = await consultar({ rows: "500", fl: ["codigo_ibge", "anomes_s", ...map.map(m => m.campo)].join(",") });
      const rows: Record<string, unknown>[] = [];
      for (const d of docs) {
        const p = periodo(d.anomes_s); if (!p) continue;
        for (const m of map) {
          const v = Number(d[m.campo]); const ind = inds?.find(i => i.codigo === m.indicador_codigo);
          if (!ind || !isFinite(v) || v === 0) continue; // a API devolve 0 para meses ainda não publicados
          rows.push({ indicador_id: ind.id, territorio_id: null, periodo: p, valor: v * Number(m.multiplicador), origem: "mds", fonte_id: fonte?.id, atualizado_em: new Date().toISOString() });
        }
      }
      if (rows.length) { const { error } = await db.from("observacoes").upsert(rows, { onConflict: "indicador_id,territorio_id,periodo,origem" }); if (error) throw error; }
      await db.from("importacoes").update({ status: "ok", linhas: rows.length, concluido_em: new Date().toISOString() }).eq("id", imp!.id);
      await db.from("fontes").update({ status: "integrada", ultima_atualizacao: new Date().toISOString() }).eq("id", fonte?.id);
      return Response.json({ ok: true, linhas: rows.length });
    } catch (e) {
      await db.from("importacoes").update({ status: "erro", erro: String(e), concluido_em: new Date().toISOString() }).eq("id", imp!.id);
      throw e;
    }
  } catch (e) { return Response.json({ ok: false, erro: String(e) }, { status: 500 }); }
});
