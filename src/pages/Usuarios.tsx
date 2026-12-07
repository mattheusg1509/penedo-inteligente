import { useEffect, useState } from "react"; import { supabase, Profile, Role } from "../lib/supabase";
const ROLES: Role[] = ["admin", "gestor", "secretario", "analista", "auditor"];
export default function Usuarios() {
  const [rows, setRows] = useState<Profile[]>([]); const [secs, setSecs] = useState<{ id: number; nome: string }[]>([]);
  const carregar = () => supabase.from("profiles").select("*").order("criado_em", { ascending: false }).then(({ data }) => setRows((data ?? []) as Profile[]));
  useEffect(() => { carregar(); supabase.from("secretarias").select("id,nome").then(({ data }) => setSecs(data ?? [])); }, []);
  async function salvar(p: Profile, patch: Partial<Profile>) { await supabase.from("profiles").update(patch).eq("id", p.id); carregar(); }
  return (
    <>
      <h1>Usuários</h1>
      <div className="card" style={{ overflowX: "auto" }}><table>
        <thead><tr><th>Nome</th><th>Perfil</th><th>Secretaria</th><th>Ativo</th></tr></thead>
        <tbody>{rows.map(p => <tr key={p.id}><td>{p.nome ?? "—"}</td>
          <td><select value={p.role} onChange={e => salvar(p, { role: e.target.value as Role })}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></td>
          <td><select value={p.secretaria_id ?? ""} onChange={e => salvar(p, { secretaria_id: e.target.value ? Number(e.target.value) : null })}><option value="">—</option>{secs.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></td>
          <td><input type="checkbox" checked={p.ativo} onChange={e => salvar(p, { ativo: e.target.checked })} /></td></tr>)}</tbody>
      </table></div>
    </>
  );
}
