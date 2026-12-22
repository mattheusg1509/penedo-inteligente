import { ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../auth";
import { publicos } from "../data/catalogo";
import { ASSUNTOS } from "../data/assuntos";
import { dataBR } from "../lib/formato";
import { abrirAssistente } from "../lib/assistente";
import { usePainel } from "../lib/painel";
import Assistente from "./Assistente";
import { BotaoTema, Icone, Marca } from "./ui";

export default function LayoutPublico({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { p } = usePainel();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [pathname]);
  const noPainel = pathname.startsWith("/dados") || pathname.startsWith("/indicador/");
  return (
    <div className="pub">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <header className="topo">
        <div className="topo-in">
          <Link to="/" className="logo"><Marca /><span>Penedo Inteligente</span></Link>
          <nav aria-label="Principal" className={menu ? "aberto" : ""}>
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/dados/saude" className={noPainel ? "active" : ""}>Painel por assunto</NavLink>
            <NavLink to="/indicadores">Procurar um número</NavLink>
            <NavLink to="/metodologia">De onde vêm os dados</NavLink>
            <Link to={profile?.ativo ? "/painel" : "/entrar"} className="nav-entrar">{profile?.ativo ? "Abrir o painel interno" : "Entrar (secretarias)"}</Link>
          </nav>
          <div className="topo-acoes">
            <button type="button" className="topo-assist" onClick={() => abrirAssistente()}><Icone n="assist" t={18} /><span>Assistente</span></button>
            <BotaoTema />
            <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-ocre">{profile?.ativo ? "Abrir o painel interno" : "Entrar"}</Link>
            <button type="button" className="topo-menu" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={menu ? "Fechar o menu" : "Abrir o menu"}><Icone n={menu ? "fechar" : "menu"} t={22} /></button>
          </div>
        </div>
      </header>
      <main id="conteudo">{children}</main>
      <footer className="rodape">
        <div className="rodape-in">
          <div className="rodape-marca">
            <div className="logo"><Marca /><span>Penedo Inteligente</span></div>
            <p>Os números oficiais de Penedo (AL) num só lugar, com a fonte de cada um. Só dados gerais da cidade: nenhum nome, CPF ou endereço de pessoas (LGPD).</p>
          </div>
          <nav aria-label="Assuntos">
            <b>Assuntos</b>
            {ASSUNTOS.map(a => <Link key={a.id} to={`/dados/${a.id}`}>{a.nome}</Link>)}
          </nav>
          <nav aria-label="O painel">
            <b>O painel</b>
            <Link to="/indicadores">Procurar um número</Link>
            <Link to="/metodologia">De onde vêm os dados</Link>
            <button type="button" className="link" onClick={() => abrirAssistente()}>Perguntar ao assistente</button>
            <Link to={profile?.ativo ? "/painel" : "/entrar"}>Acesso das secretarias</Link>
          </nav>
        </div>
        <p className="rodape-pe">
          Dados públicos de DATASUS, IBGE, INEP, MDS, FNS, Tesouro Nacional e outras fontes oficiais, reunidos pelo observatório Planejare Dados em {dataBR(p?.observatorio_em ?? publicos.coletado_em)}.
        </p>
      </footer>
      <Assistente />
    </div>
  );
}
