import { ReactNode, useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth";
import { publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import { Icone, Marca, PulseDot } from "./ui";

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
          <a href="/#numeros">Penedo em números</a>
          <NavLink to="/metodologia">Fontes e método</NavLink>
        </nav>
        <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-pri brilho">
          {profile?.ativo ? "Abrir painel" : "Entrar"} <Icone n="seta" t={16} />
        </Link>
      </header>
      <main id="conteudo">{children}</main>
      <footer className="pub-rodape">
        <div className="logo"><Marca t={28} /><span>Penedo <b>Inteligente</b></span></div>
        <p>Ecossistema municipal de inteligência de dados de Penedo (AL). Somente dados agregados: nenhum nome, CPF ou endereço de pessoas (LGPD).</p>
        <p className="mt"><PulseDot /> Dados públicos coletados em {dataBR(publicos.coletado_em)} · <Link to="/metodologia">ver fontes e método</Link></p>
      </footer>
    </div>
  );
}
