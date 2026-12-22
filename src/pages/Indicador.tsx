// Ficha de um indicador: o número, a comparação, a linha do tempo, a posição entre os 102 municípios,
// os vizinhos, a tabela e a explicação (o que mede, a conta, a ressalva e a fonte com link).
import { Link, useParams } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import { BarraAssuntos, doGrupo } from "./Assunto";
import { Comparacao, CartaoKpi } from "../components/Kpi";
import { ComparaBarras, Faixa102, LinhaTempo, Vizinhos } from "../components/Graficos";
import { assunto } from "../data/assuntos";
import {
  contraAlagoas, fontesTexto, idxRef, indice, periodoTela, posicao, provisorio, serie, usePainel, valorRef, valorTela, valorTexto,
} from "../lib/painel";
import { dataBR } from "../lib/formato";
import { Icone } from "../components/ui";

export default function Indicador() {
  const { id = "" } = useParams();
  const { p, erro } = usePainel();
  if (!p) return <LayoutPublico><BarraAssuntos /><section className="secao-p"><p className="sub">{erro ? "Não foi possível carregar os dados. Recarregue a página." : "Carregando…"}</p></section></LayoutPublico>;
  const i = indice(p)[decodeURIComponent(id)];
  if (!i) return (
    <LayoutPublico><BarraAssuntos /><section className="secao-p"><h1>Número não encontrado</h1>
      <p className="sub">Talvez ele tenha mudado de nome. <Link to="/indicadores">Procure na lista de todos os números</Link>.</p></section></LayoutPublico>
  );
  const a = assunto(i.assunto)!;
  const g = a.grupos.find(x => x.id === i.grupo);
  const v = valorTela(i, valorRef(i));
  const pos = posicao(p, i), cmp = contraAlagoas(i);
  const linhas = serie(i).slice().reverse();
  const k = idxRef(i);
  const relacionados = g ? doGrupo(p, a.id, g).filter(x => x.id !== i.id).slice(0, 4) : [];
  const fontes = [...new Set(i.fontes)].map(f => p.fontes[f]).filter(Boolean);

  return (
    <LayoutPublico>
      <BarraAssuntos atual={a.id} />
      <nav className="trilha" aria-label="Você está em">
        <Link to="/">Resumo</Link><span aria-hidden>/</span>
        <Link to={`/dados/${a.id}`}>{a.nome}</Link><span aria-hidden>/</span>
        {g && <><Link to={`/dados/${a.id}?tema=${g.id}`}>{g.nome}</Link><span aria-hidden>/</span></>}
        <b>{i.curto || i.nome}</b>
      </nav>

      <header className="ind-cab">
        <div>
          <p className="eyebrow">{a.nome}{g ? ` · ${g.nome}` : ""}</p>
          <h1>{i.nome}</h1>
          {i.mede && <p className="lead">{i.mede}</p>}
        </div>
        <div className="ind-valor cartao">
          <span className="mt">Penedo · {periodoTela(i.ref, true)}{provisorio(i) && <em className="prov">provisório</em>}</span>
          <span className="kpi-num grande"><b>{v.v}</b>{v.u && <small>{v.u}</small>}</span>
          <Comparacao i={i} />
          {cmp?.juizo && <p className={`juizo tom-${cmp.tom}`}>{cmp.tom === "bom" ? <Icone n="ok" t={16} /> : cmp.tom === "ruim" ? <Icone n="alerta" t={16} /> : <Icone n="info" t={16} />} {cmp.juizo}</p>}
          {pos && <p className="kpi-pos">{pos.texto}{pos.nota && ` (${pos.nota})`}</p>}
        </div>
      </header>

      <section className="ind-graf">
        {serie(i).length >= 2 ? (
          <div className="cartao">
            <p className="eyebrow">Ao longo do tempo</p>
            <h2 className="h-card">{i.soma ? "Penedo, período a período" : `Penedo comparado com ${[serie(i, "rs").length > 1 && "a região", serie(i, "al").length > 1 && "Alagoas", serie(i, "br").length > 1 && "o Brasil"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " e $1") || "o próprio passado"}`}</h2>
            <LinhaTempo i={i} regiao />
          </div>
        ) : !i.soma && (
          <div className="cartao">
            <p className="eyebrow">Comparação · {periodoTela(i.ref, true)}</p>
            <h2 className="h-card">Penedo, a região, Alagoas e o Brasil</h2>
            <ComparaBarras i={i} />
            <p className="nota">Este número só existe para um período (por exemplo, o Censo de 2022), por isso não há linha do tempo.</p>
          </div>
        )}
        {(i.mun || i.viz) && !i.soma && (
          <div className="ind-dupla">
            {i.mun && <div className="cartao">
              <p className="eyebrow">Entre os municípios de Alagoas</p>
              <h2 className="h-card">Onde Penedo fica, do maior para o menor</h2>
              <Faixa102 p={p} i={i} />
              <p className="nota">Passe o mouse sobre as barras para ver cada município. A linha tracejada é Alagoas.</p>
            </div>}
            {i.viz && <div className="cartao">
              <p className="eyebrow">Penedo e os vizinhos</p>
              <h2 className="h-card">{p.municipio.rs}, {periodoTela(i.ref)}</h2>
              <Vizinhos p={p} i={i} />
            </div>}
          </div>
        )}
      </section>

      <section className="ind-info">
        <div className="cartao entenda-cartao">
          <h2 className="h-card"><Icone n="info" t={20} /> Entenda este número</h2>
          <dl>
            {i.mede && <><dt>O que mede</dt><dd>{i.mede}</dd></>}
            {i.conta && <><dt>Como é calculado</dt><dd>{i.conta}</dd></>}
            {!i.soma && i.melhor !== 0 && <><dt>O que é melhor</dt><dd>{i.melhor === 1 ? "Quanto maior, melhor." : "Quanto menor, melhor."}</dd></>}
            {i.ressalva && <><dt>Cuidado ao ler</dt><dd>{i.ressalva}</dd></>}
            {i.prelim.length > 0 && <><dt>Dado provisório</dt><dd>{i.prelim.map(x => periodoTela(x)).join(", ")}: a fonte ainda pode revisar.</dd></>}
            <dt>De onde vem</dt>
            <dd>{fontes.map(f => (
              <span key={f.nome} className="fonte-item">
                {f.link ? <a href={f.link} target="_blank" rel="noreferrer">{f.nome} <Icone n="fora" t={13} /></a> : f.nome}
                <small>{f.orgao}{f.coletado_em ? ` · buscado em ${dataBR(f.coletado_em)}` : ""}</small>
              </span>
            ))}</dd>
          </dl>
        </div>
        <div className="cartao">
          <h2 className="h-card"><Icone n="lista" t={20} /> Os números, em tabela</h2>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead><tr><th>Período</th><th>Penedo</th>{!i.soma && <><th>Alagoas</th><th>Brasil</th></>}</tr></thead>
              <tbody>
                {linhas.map(({ p: per, v }) => {
                  const j = i.periodos.indexOf(per);
                  return <tr key={per} className={j === k ? "atual" : ""}><td>{periodoTela(per)}{i.prelim.includes(per) ? " *" : ""}</td><td className="num">{valorTexto(i, v)}</td>
                    {!i.soma && <><td className="num">{valorTela(i, i.al[j]).v}</td><td className="num">{valorTela(i, i.br[j]).v}</td></>}</tr>;
                })}
              </tbody>
            </table>
          </div>
          {i.prelim.length > 0 && <p className="nota">* provisório</p>}
          <p className="rodape-fonte">{fontesTexto(p, i)}</p>
        </div>
      </section>

      {relacionados.length > 0 && (
        <section className="secao-p">
          <h2 className="h-sec">Outros números de {g?.nome.toLowerCase()}</h2>
          <div className="grade-kpi">{relacionados.map(r => <CartaoKpi key={r.id} p={p} i={r} />)}</div>
          <p className="centro" style={{ marginTop: 18 }}><Link to={`/dados/${a.id}?tema=${g?.id}`} className="btn btn-sec">Ver o tema inteiro <Icone n="seta" t={16} /></Link></p>
        </section>
      )}
    </LayoutPublico>
  );
}
