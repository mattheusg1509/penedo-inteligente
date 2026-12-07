// Edge Function: coleta dados AGREGADOS do DataSUS para Penedo-AL via API de Dados Abertos da Saúde (CNES).
// Deploy: supabase functions deploy coletor-datasus --no-verify-jwt
// Uso:  POST ?modo=amostra  -> devolve a 1ª página crua (para conferir nomes de campos e parâmetros)
//       POST ?modo=coletar  -> conta os estabelecimentos do município e grava em observacoes
// Cabeçalho obrigatório: x-cron-secret
// ATENÇÃO: endpoint /cnes/estabelecimentos confirmado em fontes públicas; nomes de parâmetros/paginação NÃO foram testados.
// Ajuste por variáveis: DATASUS_BASE, DATASUS_PARAM_MUNICIPIO (padrão codigo_municipio), DATASUS_PAGE (padrão 20).
// Produção ambulatorial/hospitalar (SIA/SIH) e vacinação (PNI) usam TABNET/arquivos e ficam para uma próxima etapa.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BASE = Deno.env.get("DATASUS_BASE") ?? "https://apidadosabertos.saude.gov.br";
const PARAM_MUN = Deno.env.get("DATASUS_PARAM_MUNICIPIO") ?? "codigo_municipio";
const PAGE = Number(Deno.env.get("DATASUS_PAGE") ?? "20");
const COD6 = "270670"; // Penedo-AL (6 dígitos)

async function pagina(offset: number) {
  const u = new URL(`${BASE}/cnes/estabelecimentos`);
  u.searchParams.set(PARAM_MUN, COD6); u.searchParams.set("limit", String(PAGE)); u.searchParams.set("offset", String(offset));
  const r = await fetch(u, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`DataSUS CNES: HTTP ${r.status}`);
  const j = await r.json();
  const itens: unknown[] = Array.isArray(j) ? j : (Object.values(j ?? {}).find(Array.isArray) as unknown[] | undefined) ?? [];
  return { itens, bruto: j };
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("Não autorizado", { status: 401 });
  const modo = new URL(req.url).searchParams.get("modo") ?? "coletar";
  try {
    if (modo === "amostra") { const { itens, bruto } = await pagina(0); return Response.json({ itens_na_pagina: itens.length, exemplo: itens.slice(0, 2), chaves_resposta: Object.keys(bruto ?? {}) }); }
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: fonte } = await db.from("fontes").select("id").eq("origem", "datasus").limit(1).single();
    const { data: imp } = await db.from("importacoes").insert({ fonte_id: fonte?.id, origem: "datasus" }).select("id").single();
    try {
      let total = 0;
      for (let p = 0; p < 100; p++) { // limite de segurança: 100 páginas
        const { itens } = await pagina(p * PAGE); total += itens.length;
        if (itens.length < PAGE) break;
      }
      if (total === 0) throw new Error("Nenhum estabelecimento retornado: rode ?modo=amostra e confira o parâmetro de município");
      const { data: ind } = await db.from("indicadores").select("id").eq("codigo", "cnes_estabelecimentos").single();
      const hoje = new Date(); const periodo = `${hoje.getUTCFullYear()}-${String(hoje.getUTCMonth() + 1).padStart(2, "0")}-01`;
      const { error } = await db.from("observacoes").upsert({ indicador_id: ind!.id, territorio_id: null, periodo, valor: total, origem: "datasus", fonte_id: fonte?.id, atualizado_em: new Date().toISOString() }, { onConflict: "indicador_id,territorio_id,periodo,origem" });
      if (error) throw error;
      await db.from("importacoes").update({ status: "ok", linhas: 1, concluido_em: new Date().toISOString() }).eq("id", imp!.id);
      await db.from("fontes").update({ status: "integrada", ultima_atualizacao: new Date().toISOString() }).eq("id", fonte?.id);
      return Response.json({ ok: true, estabelecimentos: total });
    } catch (e) {
      await db.from("importacoes").update({ status: "erro", erro: String(e), concluido_em: new Date().toISOString() }).eq("id", imp!.id);
      throw e;
    }
  } catch (e) { return Response.json({ ok: false, erro: String(e) }, { status: 500 }); }
});
