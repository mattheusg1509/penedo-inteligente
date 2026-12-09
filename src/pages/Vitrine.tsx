// Vitrine pública: retrato de Penedo com dados oficiais, cada número com fonte, período e data da coleta.
import { useState } from "react";
import { Link } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import Contorno from "../components/Contorno";
import { AREAS, AreaId, SELOS, SeloId, publicos } from "../data/catalogo";
import { dataBR, fmt } from "../lib/formato";
import { CartaoIndicador, CountUp, Icone, PulseDot, Reveal, Spot } from "../components/ui";
import { useAuth } from "../auth";

const ind = (id: string) => publicos.indicadores.find(i => i.id === id);

export default function Vitrine() {
  const { profile } = useAuth();
  const [area, setArea] = useState<AreaId | "todas">("todas");
  const lista = publicos.indicadores.filter(i => area === "todas" || i.area === area);
  const destaques = ["pop_estimada", "pib", "ideb_ai", "cnes"].map(ind).filter(Boolean);
  const pop = ind("pop_estimada"), areaKm = ind("area"), dens = ind("densidade");

  return (
    <LayoutPublico>
      <section className="hero">
        <div className="hero-fundo" aria-hidden />
        <div className="hero-txt">
          <Reveal><p className="eyebrow"><PulseDot /> Dados públicos · coletados em {dataBR(publicos.coletado_em)}</p></Reveal>
          <Reveal delay={80}><h1>Penedo em dados <span className="grad">que dá para conferir</span>.</h1></Reveal>
          <Reveal delay={160}><p className="lead">Os indicadores públicos do município num só lugar, cada um com fonte, período de referência e data da coleta. As secretarias acompanham o restante no painel interno.</p></Reveal>
          <Reveal delay={240} className="hero-ctas">
            <a href="#numeros" className="btn btn-pri brilho">Ver os números <Icone n="seta" t={16} /></a>
            <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-sec"><Icone n="cadeado" t={16} /> Painel das secretarias</Link>
          </Reveal>
        </div>
        <Reveal delay={120} className="hero-mapa">
          <Spot className="mapa-moldura">
            <Contorno geo={publicos.malha} w={520} h={420} />
            <div className="chip chip-a"><small>População estimada</small><b>{fmt(pop?.valor, "int")}</b><span>{pop?.periodo}</span></div>
            <div className="chip chip-b"><small>Área territorial</small><b>{fmt(areaKm?.valor, "dec1")} km²</b><span>{areaKm?.periodo}</span></div>
            <div className="chip chip-c"><small>Densidade</small><b>{fmt(dens?.valor, "dec1")} hab/km²</b><span>cálculo · {dens?.periodo}</span></div>
            <p className="legenda-mapa">Contorno oficial · IBGE Malhas Territoriais</p>
          </Spot>
        </Reveal>
      </section>

      <section className="faixa-destaques" aria-label="Destaques">
        {destaques.map((d, k) => d && (
          <Reveal key={d.id} delay={k * 90} className="destaque">
            <small>{d.nome}</small>
            <b>{d.formato === "brl" ? <CountUp valor={d.valor / 1e9} formato="dec2" /> : <CountUp valor={d.valor} formato={d.formato} />}{d.formato === "brl" ? <em> bi</em> : null}</b>
            <span>{d.formato === "brl" ? "R$ · " : ""}{d.unidade !== "R$" ? d.unidade + " · " : ""}{d.periodo}</span>
          </Reveal>
        ))}
      </section>

      <section id="numeros" className="secao">
        <Reveal className="secao-cab">
          <p className="eyebrow">Penedo em números</p>
          <h2>O município pelos dados oficiais</h2>
          <p className="lead">Comparação com Alagoas só quando os dois têm o dado do mesmo ano e na mesma régua. Se um número falta, aparece como falta: nada é estimado para preencher lacuna.</p>
        </Reveal>
        <div className="filtros" role="tablist" aria-label="Filtrar por área">
          {(["todas", ...Object.keys(AREAS)] as (AreaId | "todas")[]).map(a => (
            <button key={a} role="tab" aria-selected={area === a} className={area === a ? "on" : ""} onClick={() => setArea(a)}>
              {a === "todas" ? "Todas as áreas" : AREAS[a as AreaId]}
              <span>{a === "todas" ? publicos.indicadores.length : publicos.indicadores.filter(i => i.area === a).length}</span>
            </button>
          ))}
        </div>
        <div className="grade-ind">
          {lista.map((i, k) => <CartaoIndicador key={area + i.id} ind={i} delay={(k % 3) * 90} />)}
        </div>
      </section>

      <section className="secao secao-selos">
        <Reveal className="secao-cab">
          <p className="eyebrow">Como ler</p>
          <h2>Cada número diz de onde veio</h2>
        </Reveal>
        <div className="grade-selos">
          {(Object.keys(SELOS) as SeloId[]).map((s, k) => (
            <Reveal key={s} delay={k * 80}>
              <Spot className="selo-card"><span className={`selo selo-${s}`}>{SELOS[s].curto}</span><h3>{SELOS[s].nome}</h3><p>{SELOS[s].explica}</p></Spot>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="secao">
        <Reveal className="secao-cab">
          <p className="eyebrow">Painel interno</p>
          <h2>Para as secretarias, o retrato completo</h2>
          <p className="lead">Com login e perfil por secretaria, os servidores autorizados lançam e cruzam os dados que só a Prefeitura tem.</p>
        </Reveal>
        <div className="grade-recursos">
          {[
            ["painel", "Painel", "Série de cada indicador, com a origem de cada número: coleta oficial ou registro da secretaria."],
            ["mapa", "Território", "Bairros e povoados sobre o contorno oficial do município, com o valor de cada indicador."],
            ["cruz", "Cruzamento", "Dois indicadores lado a lado por território, com a correlação e o aviso de que ela não prova causa."],
            ["lancar", "Lançar dados", "Cada secretaria registra os números do seu setor, com autoria e trilha de auditoria."],
          ].map(([ic, t, d], k) => (
            <Reveal key={t} delay={k * 80}>
              <Spot className="recurso"><span className="ico"><Icone n={ic} t={22} /></span><h3>{t}</h3><p>{d}</p></Spot>
            </Reveal>
          ))}
        </div>
        <Reveal className="cta-final">
          <div><h3>Acesso restrito a servidores autorizados</h3><p>O cadastro é criado desativado e liberado por um administrador, com o perfil e a secretaria de cada pessoa.</p></div>
          <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-pri brilho">{profile?.ativo ? "Abrir painel" : "Entrar no painel"} <Icone n="seta" t={16} /></Link>
        </Reveal>
      </section>
    </LayoutPublico>
  );
}
