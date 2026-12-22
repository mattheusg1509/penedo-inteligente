import { NavLink, Link, useLocation } from "react-router-dom";
import { ReactNode, useEffect, useState } from "react";
import { useAuth } from "../auth";
import { publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import { abrirAssistente } from "../lib/assistente";
import Assistente from "./Assistente";
import { BotaoTema, Icone, Marca } from "./ui";

const PAPEL: Record<string, string> = { admin: "Administrador", gestor: "Gestor", secretario: "Secretário", analista: "Analista", auditor: "Auditor" };

/** Item do menu com uma linha explicando para que serve: quem chega pela primeira vez não precisa adivinhar. */
const Item = ({ to, ico, nome, diz }: { to: string; ico: string; nome: string; diz: string }) => (
  <NavLink to={to}><Icone n={ico} t={20} /><span>{nome}<small>{diz}</small></span></NavLink>
);

export default function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [pathname]);
  const r = profile!.role;
  const nome = profile!.nome ?? "Usuário";
  const iniciais = nome.split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase()).join("");
  return (
    <div className="shell">
      <aside className={`lateral${menu ? " aberta" : ""}`}>
        <div className="lateral-topo">
          <Link to="/painel" className="logo"><Marca /><span>Penedo Inteligente<small>Painel das secretarias</small></span></Link>
          <button type="button" className="lateral-menu" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={menu ? "Fechar o menu" : "Abrir o menu"}><Icone n={menu ? "fechar" : "menu"} t={22} /></button>
        </div>
        <nav aria-label="Painel">
          <span className="grupo">Ver os números</span>
          <Item to="/painel" ico="painel" nome="Resumo" diz="Os números das secretarias" />
          <Item to="/dados/saude" ico="saude" nome="Dados oficiais" diz="Saúde, educação, assistência e mais" />
          <Item to="/mapa" ico="mapa" nome="Mapa" diz="Os números por bairro e povoado" />
          <Item to="/cruzamento" ico="cruz" nome="Comparar" diz="Um número anda junto com outro?" />
          {(r === "secretario" || r === "admin") && <><span className="grupo">Trabalhar</span>
            <Item to="/lancamento" ico="lancar" nome="Lançar dados" diz="Registrar o número do mês" /></>}
          {r === "admin" && <Item to="/usuarios" ico="usuarios" nome="Pessoas" diz="Liberar e organizar acessos" />}
          <span className="grupo">Ajuda</span>
          <Item to="/metodologia" ico="livro" nome="De onde vêm os dados" diz="Fontes e regras" />
          <Item to="/" ico="globo" nome="Página pública" diz="O que qualquer pessoa vê" />
        </nav>
        <div className="lateral-pe">
          <p className="status">Dados públicos de {dataBR(publicos.coletado_em)}</p>
          <div className="usuario">
            <span className="avatar" aria-hidden>{iniciais || "U"}</span>
            <span className="quem"><b>{nome}</b><small>{PAPEL[r] ?? r}</small></span>
            <button className="btn-icone" onClick={signOut} title="Sair" aria-label="Sair"><Icone n="sair" /></button>
          </div>
        </div>
      </aside>
      <div className="shell-corpo">
        <header className="barra-interna">
          <button type="button" className="pergunta-atalho" onClick={() => abrirAssistente()}>
            <Icone n="assist" t={20} /><span>Pergunte ao assistente: “como está a saúde?”</span>
          </button>
          <BotaoTema />
        </header>
        <main className="area" id="conteudo">{children}</main>
      </div>
      <Assistente />
    </div>
  );
}
