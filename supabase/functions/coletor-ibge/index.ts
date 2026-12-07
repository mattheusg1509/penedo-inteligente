// Edge Function: coleta população (IBGE Agregados) e malha municipal (IBGE Malhas) de Penedo-AL.
// Deploy: supabase functions deploy coletor-ibge --no-verify-jwt
// Segredos: supabase secrets set CRON_SECRET=... (SUPABASE_URL e SERVICE_ROLE já existem na plataforma)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MUNICIPIO = "2706703";                 // Penedo-AL
const AGREGADO = Deno.env.get("IBGE_AGREGADO") ?? "6579";   // estimativas de população (CONFIRMAR na documentação)
const VARIAVEL = Deno.env.get("IBGE_VARIAVEL") ?? "9324";   // população residente estimada (CONFIRMAR)
const BASE = "https://servicodados.ibge.gov.br/api/v3";

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("Não autorizado", { status: 401 });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: fonte } = await db.from("fontes").select("id").eq("origem", "ibge").limit(1).single();
  const { data: imp } = await db.from("importacoes").insert({ fonte_id: fonte?.id, origem: "ibge" }).select("id").single();
  try {
    const { data: ind } = await db.from("indicadores").select("id").eq("codigo", "pop_total").single();
    if (!ind) throw new Error("Indicador pop_total não encontrado");

    // 1) População: últimos 6 períodos
    const r = await fetch(`${BASE}/agregados/${AGREGADO}/periodos/-6/variaveis/${VARIAVEL}?localidades=N6[${MUNICIPIO}]`);
    if (!r.ok) throw new Error(`IBGE agregados: HTTP ${r.status}`);
    const json = await r.json();
    const serie: Record<string, string> = json?.[0]?.resultados?.[0]?.series?.[0]?.serie ?? {};
    const rows = Object.entries(serie).filter(([, v]) => v && !isNaN(Number(v))).map(([ano, v]) => ({
      indicador_id: ind.id, territorio_id: null, periodo: `${String(ano).slice(0, 4)}-01-01`,
      valor: Number(v), origem: "ibge", fonte_id: fonte?.id, atualizado_em: new Date().toISOString(),
    }));
    if (rows.length) {
      const { error } = await db.from("observacoes").upsert(rows, { onConflict: "indicador_id,territorio_id,periodo,origem" });
      if (error) throw error;
    }

    // 2) Malha municipal (GeoJSON)
    const m = await fetch(`${BASE}/malhas/municipios/${MUNICIPIO}?formato=application/vnd.geo+json&qualidade=intermediaria`);
    if (!m.ok) throw new Error(`IBGE malhas: HTTP ${m.status}`);
    await db.from("geometrias").upsert({ codigo_ibge: MUNICIPIO, geojson: await m.json(), atualizado_em: new Date().toISOString() });

    await db.from("importacoes").update({ status: "ok", linhas: rows.length, concluido_em: new Date().toISOString() }).eq("id", imp!.id);
    await db.from("fontes").update({ status: "integrada", ultima_atualizacao: new Date().toISOString() }).eq("id", fonte?.id);
    return Response.json({ ok: true, linhas: rows.length });
  } catch (e) {
    await db.from("importacoes").update({ status: "erro", erro: String(e), concluido_em: new Date().toISOString() }).eq("id", imp!.id);
    return Response.json({ ok: false, erro: String(e) }, { status: 500 });
  }
});
