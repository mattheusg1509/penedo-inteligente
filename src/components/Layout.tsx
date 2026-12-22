import { NavLink, Link } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "../auth";
import { publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import { BotaoTema, Icone, Marca, PulseDot } from "./ui";

const PAPEL: Record<string, string> = { admin: "Administrador", gestor: "Gestor", secretario: "Secretário", analista: "Analista", auditor: "Auditor" };

/** Item do menu com uma linha explicando para que serve: quem chega pela primeira vez não precisa adivinhar. */
const Item = ({ to, ico, nome, diz }: { to: string; ico: string; nome: string; diz: string }) => (
  <NavLink to={to}><Icone n={ico} /><span>{nome}<small>{diz}</small></span></NavLink>
);

export default function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const r = profile!.role;
  const nome = profile!.nome ?? "Usuário";
  const iniciais = nome.split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase()).join("");
  return (
    <div className="shell">
      <aside className="lateral">
        <Link to="/" className="logo"><Marca /><span>Penedo <b>Inteligente</b><small>Painel das secretarias</small></span></Link>
        <nav aria-label="Painel">
          <span className="grupo">Ver os números</span>
          <Item to="/painel" ico="painel" nome="Resumo" diz="Todos os números e a evolução" />
          <Item to="/dados/saude" ico="saude" nome="Painel de dados oficiais" diz="Saúde, educação, assistência e mais" />
          <Item to="/mapa" ico="mapa" nome="Mapa" diz="Os números por bairro e povoado" />
          <Item to="/cruzamento" ico="cruz" nome="Comparar" diz="Um número anda junto com outro?" />
          {(r === "secretario" || r === "admin") && <><span className="grupo">Trabalhar</span>
            <Item to="/lancamento" ico="lancar" nome="Lançar dados" diz="Registrar o número do mês" /></>}
          {r === "admin" && <Item to="/usuarios" ico="usuarios" nome="Pessoas" diz="Liberar e organizar acessos" />}
          <span className="grupo">Ajuda</span>
          <Item to="/metodologia" ico="livro" nome="De onde vêm os dados" diz="Fontes e regras" />
        </nav>
        <div className="grow" />
        <BotaoTema />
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
