// Painel de um assunto: os principais números, o que pede atenção / o que vai bem, e cada tema com
// um gráfico em destaque (Penedo × Alagoas × Brasil) e todos os cartões do tema.
import { useMemo } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import { CartaoKpi, Esqueleto, ItemLeitura } from "../components/Kpi";
import { LinhaTempo, Vizinhos } from "../components/Graficos";
import { ASSUNTOS, assunto, Grupo } from "../data/assuntos";
import { contraAlagoas, fonteCurta, indice, Indicador, ordenar, Painel, periodoTela, serie, SEV, usePainel } from "../lib/painel";
import { Icone } from "../components/ui";

export function BarraAssuntos({ atual }: { atual?: string }) {
  return (
    <nav className="barra-assuntos" aria-label="Assuntos do painel">
      <div className="ba-in">
        <Link to="/" className="ba-item"><Icone n="painel" t={18} /><span>Resumo</span></Link>
        {ASSUNTOS.map(a => (
          <Link key={a.id} to={`/dados/${a.id}`} className="ba-item" aria-current={a.id === atual ? "page" : undefined} style={{ ["--cor" as string]: a.cor }}>
            <Icone n={a.icone} t={18} /><span>{a.nome}</span>
          </Link>
        ))}
        <Link to="/indicadores" className="ba-item" aria-current={atual === "busca" ? "page" : undefined}><Icone n="busca" t={18} /><span>Procurar</span></Link>
      </div>
    </nav>
  );
}

/** Indicadores de um grupo: os do próprio grupo do assunto, ou a lista escolhida a dedo. */
export function doGrupo(p: Painel, assuntoId: string, g: Grupo): Indicador[] {
  const ix = indice(p);
  const lista = g.ids ? g.ids.map(id => ix[id]).filter(Boolean) : p.indicadores.filter(i => i.assunto === assuntoId && i.grupo === g.id);
  // primeiro as taxas que se comparam com Alagoas (maior diferença antes), depois as contagens
  return [...lista].filter(i => i.ref).sort((a, b) => {
    const ca = contraAlagoas(a), cb = contraAlagoas(b);
    if (!!ca !== !!cb) return ca ? -1 : 1;
    return Math.abs(cb?.d ?? 0) - Math.abs(ca?.d ?? 0);
  });
}
/** O gráfico do tema: a primeira taxa com linha do tempo e comparação; se não houver, a primeira com série. */
function principal(lista: Indicador[]) {
  return lista.find(i => !i.soma && i.melhor !== 0 && serie(i).length >= 3 && serie(i, "al").length >= 2)
    ?? lista.find(i => !i.soma && serie(i).length >= 3) ?? lista.find(i => serie(i).length >= 3);
}

export default function Assunto() {
  const { id } = useParams();
  const a = assunto(id);
  const { p } = usePainel();
  const [params, setParams] = useSearchParams();
  const grupos = useMemo(() => (p && a ? a.grupos.map(g => ({ g, lista: doGrupo(p, a.id, g) })).filter(x => x.lista.length) : []), [p, a]);
  if (!a) return <Navigate to="/" replace />;
  const gSel = grupos.find(x => x.g.id === params.get("tema")) ?? grupos[0];
  const ix = p ? indice(p) : null;
  const lei = p ? p.leituras.filter(l => ix![l.i]?.assunto === a.id || a.grupos.some(g => g.ids?.includes(l.i))) : [];
  const ruins = p ? ordenar(p, lei.filter(l => SEV[l.sev].tom === "ruim")) : [], boas = p ? ordenar(p, lei.filter(l => SEV[l.sev].tom === "bom")) : [];
  const total = p ? new Set(grupos.flatMap(x => x.lista.map(i => i.id))).size : 0;
  const graf = gSel ? principal(gSel.lista) : undefined;

  return (
    <LayoutPublico>
      <BarraAssuntos atual={a.id} />
      <header className="ass-cab" style={{ ["--cor" as string]: a.cor }}>
        <span className="ass-ic"><Icone n={a.icone} t={30} /></span>
        <div>
          <p className="eyebrow">Painel de Penedo · {a.nome}</p>
          <h1>{a.nome}</h1>
          <p className="lead">{a.intro}</p>
          {p && <p className="ass-resumo">
            <span>{total} indicadores</span>
            {ruins.length > 0 && <span className="chip tom-ruim"><Icone n="alerta" t={14} /> {ruins.length} pede{ruins.length > 1 ? "m" : ""} atenção</span>}
            {boas.length > 0 && <span className="chip tom-bom"><Icone n="ok" t={14} /> {boas.length} vai bem</span>}
          </p>}
        </div>
      </header>

      <section className="secao-p">
        <h2 className="h-sec">Os principais números</h2>
        {p ? <div className="grade-kpi">{a.destaques.map(d => ix![d]).filter(i => i?.ref).map(i => <CartaoKpi key={i.id} p={p} i={i} destaque />)}</div> : <Esqueleto n={8} />}
      </section>

      {p && lei.length > 0 && (
        <section className="secao-p">
          <h2 className="h-sec">O que as regras encontraram</h2>
          <div className="leituras">
            <div>
              <h3 className="leit-cab"><Icone n="alerta" t={20} /> Pede atenção <span>{ruins.length}</span></h3>
              {ruins.length ? <ul className="lista-leit">{ruins.slice(0, 6).map(l => <ItemLeitura key={l.id} p={p} i={ix![l.i]} l={l} />)}</ul>
                : <p className="vazio-leit">Nenhum número deste assunto está 10% ou mais pior que Alagoas.</p>}
            </div>
            <div>
              <h3 className="leit-cab bom"><Icone n="ok" t={20} /> Vai bem <span>{boas.length}</span></h3>
              {boas.length ? <ul className="lista-leit">{boas.slice(0, 6).map(l => <ItemLeitura key={l.id} p={p} i={ix![l.i]} l={l} />)}</ul>
                : <p className="vazio-leit">Nenhum número deste assunto está 10% ou mais melhor que Alagoas.</p>}
            </div>
          </div>
        </section>
      )}

      {p && gSel && (
        <section className="secao-p" id="temas">
          <h2 className="h-sec">Explore por tema</h2>
          <div className="temas" role="tablist" aria-label={`Temas de ${a.nome}`}>
            {grupos.map(({ g, lista }) => (
              <button key={g.id} type="button" role="tab" aria-selected={g.id === gSel.g.id} className="tema"
                onClick={() => setParams(q => { q.set("tema", g.id); return q; }, { replace: true, preventScrollReset: true })}>
                {g.nome}<small>{lista.length}</small>
              </button>
            ))}
          </div>
          <div className="tema-painel entra" key={gSel.g.id} role="tabpanel">
            {graf && (
              <div className="tema-destaque">
                <div className="cartao graf-cartao">
                  <div className="graf-cab">
                    <div><p className="eyebrow">Ao longo do tempo</p><h3>{graf.nome}</h3></div>
                    <Link to={`/indicador/${encodeURIComponent(graf.id)}`} className="btn btn-sec btn-p">Ver detalhes <Icone n="seta" t={16} /></Link>
                  </div>
                  <LinhaTempo i={graf} altura={250} />
                  <p className="rodape-fonte">{fonteCurta(p, graf.fontes[0])} · até {periodoTela(graf.ref)}</p>
                </div>
                {graf.viz && !graf.soma && (
                  <div className="cartao">
                    <p className="eyebrow">Penedo e os vizinhos</p>
                    <h3 className="h-card">{p.municipio.rs}, em {periodoTela(graf.ref)}</h3>
                    <Vizinhos p={p} i={graf} />
                  </div>
                )}
              </div>
            )}
            <div className="grade-kpi">{gSel.lista.map(i => <CartaoKpi key={i.id} p={p} i={i} />)}</div>
          </div>
        </section>
      )}
      {!p && <section className="secao-p"><Esqueleto n={8} /></section>}
    </LayoutPublico>
  );
}
