import { useEffect, useState } from "react";
import { supabase, Profile, Role } from "../lib/supabase";
import { CabecalhoPagina, Reveal } from "../components/ui";

const ROLES: Role[] = ["admin", "gestor", "secretario", "analista", "auditor"];
const PAPEL: Record<Role, string> = { admin: "Administrador", gestor: "Gestor", secretario: "Secretário", analista: "Analista", auditor: "Auditor" };

export default function Usuarios() {
  const [rows, setRows] = useState<Profile[]>([]); const [secs, setSecs] = useState<{ id: number; nome: string }[]>([]);
  const carregar = () => supabase.from("profiles").select("*").order("criado_em", { ascending: false }).then(({ data }) => setRows((data ?? []) as Profile[]));
  useEffect(() => { carregar(); supabase.from("secretarias").select("id,nome").then(({ data }) => setSecs(data ?? [])); }, []);
  async function salvar(p: Profile, patch: Partial<Profile>) { await supabase.from("profiles").update(patch).eq("id", p.id); carregar(); }
  const pendentes = rows.filter(r => !r.ativo).length;
  return (
    <>
      <CabecalhoPagina titulo="Usuários" sub={<>{rows.length} cadastros{pendentes > 0 && <> · <b className="txt-ambar">{pendentes} aguardando ativação</b></>}. Defina perfil e secretaria e ative o acesso.</>} />
      <Reveal className="cartao">
        <div className="tabela-wrap">
          <table className="tabela">
            <thead><tr><th>Nome</th><th>Perfil</th><th>Secretaria</th><th>Acesso</th></tr></thead>
            <tbody>{rows.map(p => (
              <tr key={p.id} className={p.ativo ? "" : "pendente"}>
                <td><span className="pessoa"><span className="avatar">{(p.nome ?? "?").slice(0, 1).toUpperCase()}</span>{p.nome ?? "—"}</span></td>
                <td><select aria-label={`Perfil de ${p.nome ?? "usuário"}`} value={p.role} onChange={e => salvar(p, { role: e.target.value as Role })}>{ROLES.map(r => <option key={r} value={r}>{PAPEL[r]}</option>)}</select></td>
                <td><select aria-label={`Secretaria de ${p.nome ?? "usuário"}`} value={p.secretaria_id ?? ""} onChange={e => salvar(p, { secretaria_id: e.target.value ? Number(e.target.value) : null })}><option value="">—</option>{secs.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></td>
                <td><label className="interruptor"><input type="checkbox" checked={p.ativo} onChange={e => salvar(p, { ativo: e.target.checked })} /><span aria-hidden /><em>{p.ativo ? "Ativo" : "Pendente"}</em></label></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Reveal>
    </>
  );
}
