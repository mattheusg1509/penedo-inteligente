import { NavLink } from "react-router-dom"; import { ReactNode } from "react"; import { useAuth } from "../auth";
export default function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth(); const r = profile!.role;
  return (
    <div className="shell">
      <nav>
        <div className="logo">PENEDO INTELIGENTE<small>Ecossistema Municipal de Inteligência de Dados</small></div>
        <NavLink to="/" end>Painel</NavLink>
        <NavLink to="/mapa">Território</NavLink>
        <NavLink to="/cruzamento">Cruzamento</NavLink>
        {(r === "secretario" || r === "admin") && <NavLink to="/lancamento">Lançar dados</NavLink>}
        {r === "admin" && <NavLink to="/usuarios">Usuários</NavLink>}
        <div className="grow" /><p className="mt">{profile!.nome ?? "Usuário"} · {r}</p><button onClick={signOut}>Sair</button>
      </nav>
      <main>{children}</main>
    </div>
  );
}
