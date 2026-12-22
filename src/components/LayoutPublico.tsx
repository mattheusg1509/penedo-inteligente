import { ReactNode, useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth";
import { publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import { BotaoTema, Icone, Marca, PulseDot } from "./ui";

export default function LayoutPublico({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const f = () => setRolou(scrollY > 24);
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  return (
    <div className="pub">
      <header className={`pub-top${rolou ? " rolou" : ""}`}>
        <Link to="/" className="logo"><Marca /><span>Penedo <b>Inteligente</b></span></Link>
        <nav aria-label="Principal">
          <NavLink to="/dados/saude">Painel</NavLink>
          <NavLink to="/indicadores">Procurar um número</NavLink>
          <NavLink to="/metodologia">De onde vêm os dados</NavLink>
        </nav>
        <div className="pub-acoes">
          <BotaoTema />
          <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-pri brilho">
            {profile?.ativo ? "Abrir painel" : "Entrar"} <Icone n="seta" t={16} />
          </Link>
        </div>
      </header>
      <main id="conteudo">{children}</main>
      <footer className="pub-rodape">
        <div className="logo"><Marca t={28} /><span>Penedo <b>Inteligente</b></span></div>
        <p>Os números de Penedo (AL) num só lugar. Só dados gerais da cidade: nenhum nome, CPF ou endereço de pessoas (LGPD).</p>
        <p className="mt"><PulseDot /> Dados públicos de DATASUS, IBGE, INEP, MDS, FNS, Tesouro e outras fontes oficiais, via observatório Planejare Dados ({dataBR(publicos.coletado_em)}) · <Link to="/metodologia">ver todas as fontes</Link></p>
      </footer>
    </div>
  );
}
