import { NavLink, Link } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "../auth";
import { publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import { Icone, Marca, PulseDot } from "./ui";

const PAPEL: Record<string, string> = { admin: "Administrador", gestor: "Gestor", secretario: "Secretário", analista: "Analista", auditor: "Auditor" };

export default function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const r = profile!.role;
  const nome = profile!.nome ?? "Usuário";
  const iniciais = nome.split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase()).join("");
  return (
    <div className="shell">
      <aside className="lateral">
        <Link to="/" className="logo"><Marca /><span>Penedo <b>Inteligente</b><small>Inteligência de dados municipal</small></span></Link>
        <nav aria-label="Painel">
          <span className="grupo">Análise</span>
          <NavLink to="/painel"><Icone n="painel" />Painel</NavLink>
          <NavLink to="/mapa"><Icone n="mapa" />Território</NavLink>
          <NavLink to="/cruzamento"><Icone n="cruz" />Cruzamento</NavLink>
          {(r === "secretario" || r === "admin") && <><span className="grupo">Gestão</span><NavLink to="/lancamento"><Icone n="lancar" />Lançar dados</NavLink></>}
          {r === "admin" && <NavLink to="/usuarios"><Icone n="usuarios" />Usuários</NavLink>}
          <span className="grupo">Referência</span>
          <NavLink to="/metodologia"><Icone n="livro" />Fontes e método</NavLink>
        </nav>
        <div className="grow" />
        <p className="status"><PulseDot /> Dados públicos de {dataBR(publicos.coletado_em)}</p>
        <div className="usuario">
          <span className="avatar" aria-hidden>{iniciais || "U"}</span>
          <span className="quem"><b>{nome}</b><small>{PAPEL[r] ?? r}</small></span>
          <button className="btn-icone" onClick={signOut} title="Sair" aria-label="Sair"><Icone n="sair" /></button>
        </div>
      </aside>
      <main className="area">{children}</main>
    </div>
  );
}
