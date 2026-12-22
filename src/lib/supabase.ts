import { createClient } from "@supabase/supabase-js";
// Banco do EVA (Planejare OS): o Penedo Inteligente vive no schema "penedo", com o mesmo login da suíte.
// Endereço e chave pública podem ficar no código; quem protege os dados é o RLS.
const URL_EVA = "https://vqeuamblgjxsfxudakld.supabase.co";
const CHAVE_EVA = "sb_publishable_MpZOrs5s4fo4Te2pppeK1w_3hcYVe-K";
export const supabase = createClient(
  import.meta.env.VITE_PENEDO_SUPABASE_URL || URL_EVA,
  import.meta.env.VITE_PENEDO_SUPABASE_KEY || CHAVE_EVA,
  { db: { schema: "penedo" } },
);
export type Role = "admin" | "gestor" | "secretario" | "analista" | "auditor";
export interface Profile { id: string; nome: string | null; role: Role; secretaria_id: number | null; ativo: boolean }
export interface Indicador { id: number; codigo: string; nome: string; unidade: string | null; area: string; secretaria_id: number | null }
export interface Territorio { id: number; nome: string; tipo: string }
