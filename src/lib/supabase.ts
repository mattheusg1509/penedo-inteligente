import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export type Role = "admin" | "gestor" | "secretario" | "analista" | "auditor";
export interface Profile { id: string; nome: string | null; role: Role; secretaria_id: number | null; ativo: boolean }
export interface Indicador { id: number; codigo: string; nome: string; unidade: string | null; area: string; secretaria_id: number | null }
export interface Territorio { id: number; nome: string; tipo: string }
