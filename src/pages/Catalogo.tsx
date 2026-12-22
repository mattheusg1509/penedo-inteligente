// Procurar um número: busca por palavra (sem acento, sem maiúscula) e filtro por assunto.
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import { BarraAssuntos } from "./Assunto";
import { ASSUNTOS } from "../data/assuntos";
import { contraAlagoas, fonteCurta, periodoTela, usePainel, valorRef, valorTela } from "../lib/painel";
import { Icone } from "../components/ui";

const limpa = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const SUGESTOES = ["vacina", "dengue", "bolsa família", "IDEB", "esgoto", "médicos", "leitos", "pré-natal", "salário", "idosos"];

export default function Catalogo() {
  const { p } = usePainel();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "", ass = params.get("assunto") ?? "";
  const muda = (k: string, v: string) => setParams(x => { if (v) x.set(k, v); else x.delete(k); return x; }, { replace: true });
  const lista = useMemo(() => {
    if (!p) return [];
    const termos = limpa(q).split(/\s+/).filter(Boolean);
    return p.indicadores.filter(i => i.ref && (!ass || i.assunto === ass) &&
      termos.every(t => limpa(`${i.nome} ${i.curto ?? ""} ${i.mede ?? ""} ${i.un}`).includes(t)));
  }, [p, q, ass]);

  return (
    <LayoutPublico>
      <BarraAssuntos atual="busca" />
      <section className="secao-p">
        <p className="eyebrow">Todos os números</p>
        <h1>Procurar um número</h1>
        <p className="lead">Escreva uma palavra, como “vacina”, “escola” ou “esgoto”. A lista mostra o último valor de Penedo e a comparação com Alagoas.</p>
        <div className="busca">
          <Icone n="busca" t={20} />
          <input type="search" value={q} onChange={e => muda("q", e.target.value)} placeholder="O que você procura?" aria-label="Procurar um número" autoFocus />
        </div>
        <div className="sugestoes">
          <span className="mt">Sugestões:</span>
          {SUGESTOES.map(s => <button key={s} type="button" className="chip-btn" onClick={() => muda("q", s)}>{s}</button>)}
        </div>
        <div className="filtro-ass" role="group" aria-label="Filtrar por assunto">
          <button type="button" aria-pressed={!ass} onClick={() => muda("assunto", "")}>Todos</button>
          {ASSUNTOS.map(a => <button key={a.id} type="button" aria-pressed={ass === a.id} onClick={() => muda("assunto", a.id)}><Icone n={a.icone} t={16} /> {a.nome}</button>)}
        </div>
        {p && <p className="mt" aria-live="polite">{lista.length} {lista.length === 1 ? "número encontrado" : "números encontrados"}</p>}
        <ul className="cat-lista">
          {lista.slice(0, 200).map(i => {
            const v = valorTela(i, valorRef(i)), c = contraAlagoas(i), a = ASSUNTOS.find(x => x.id === i.assunto)!;
            return (
              <li key={i.id}>
                <Link to={`/indicador/${encodeURIComponent(i.id)}`}>
                  <span className="cat-ic" style={{ ["--cor" as string]: a.cor }}><Icone n={a.icone} t={18} /></span>
                  <span className="cat-nome"><b>{i.curto || i.nome}</b><small>{a.nome} · {periodoTela(i.ref)} · {fonteCurta(p!, i.fontes[0])}</small></span>
                  <span className="cat-v"><b>{v.v}</b>{v.u && <small>{v.u}</small>}</span>
                  <span className={`cat-cmp tom-${c?.tom ?? "neutro"}`}>{c ? <>{c.seta} {c.igual ? "igual a AL" : c.texto.replace(" de Alagoas", " de AL")}</> : ""}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {lista.length > 200 && <p className="nota">Mostrando os 200 primeiros. Escreva mais uma palavra para achar mais rápido.</p>}
      </section>
    </LayoutPublico>
  );
}
