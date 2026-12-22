// Peças do painel: cartão de número (stat tile com comparação e mini-linha), item de leitura e esqueleto.
import { Link } from "react-router-dom";
import {
  contraAlagoas, contraAnterior, fonteCurta, fraseLeitura, Indicador, Leitura, Painel, periodoTela, posicao, provisorio,
  serie, SEV, tituloLeitura, valorRef, valorTela,
} from "../lib/painel";
import { Icone } from "./ui";
import { ASSUNTOS } from "../data/assuntos";

/** Mini-linha: só Penedo, uma cor, sem eixo (o cartão já diz o valor). Janela mínima de 10% evita drama falso. */
export function Mini({ i }: { i: Indicador }) {
  const s = serie(i).slice(-10);
  if (s.length < 3) return null;
  const W = 112, H = 34, vs = s.map(x => x.v);
  const media = vs.reduce((a, b) => a + b, 0) / vs.length;
  const dy = Math.max(Math.max(...vs) - Math.min(...vs), Math.abs(media) * 0.1) || 1;
  const lo = (Math.max(...vs) + Math.min(...vs)) / 2 - dy / 2;
  const pts = vs.map((v, k) => [(k / (vs.length - 1)) * (W - 6) + 3, H - 4 - ((v - lo) / dy) * (H - 8)]);
  const d = pts.map((q, k) => (k ? "L" : "M") + q[0].toFixed(1) + "," + q[1].toFixed(1)).join("");
  const [ux, uy] = pts[pts.length - 1];
  return (
    <svg className="mini" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img"
      aria-label={`Evolução de ${periodoTela(s[0].p)} a ${periodoTela(s[s.length - 1].p)}`}>
      <path d={d} fill="none" stroke="var(--pri-fill)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={ux} cy={uy} r="3.5" fill="var(--pri-fill)" stroke="var(--sup)" strokeWidth="2" />
    </svg>
  );
}

export function Comparacao({ i, compacto = false }: { i: Indicador; compacto?: boolean }) {
  const c = contraAlagoas(i);
  if (c) return (
    <p className={`cmp tom-${c.tom}`}>
      <b><span aria-hidden>{c.seta}</span> {c.texto}</b>{!compacto && <span className="cmp-ref"> (Alagoas: {valorTela(i, c.al).v})</span>}
    </p>
  );
  const a = contraAnterior(i);
  if (a) return <p className={`cmp tom-${a.tom}`}><b><span aria-hidden>{a.seta}</span> {a.texto}</b></p>;
  return null;
}

export function CartaoKpi({ p, i, destaque = false }: { p: Painel; i: Indicador; destaque?: boolean }) {
  const v = valorTela(i, valorRef(i));
  const pos = posicao(p, i);
  return (
    <Link to={`/indicador/${encodeURIComponent(i.id)}`} className={`kpi${destaque ? " kpi-dest" : ""}`}>
      <span className="kpi-nome">{i.curto || i.nome}</span>
      <span className="kpi-linha">
        <span className="kpi-num"><b>{v.v}</b>{v.u && <small>{v.u}</small>}</span>
        <Mini i={i} />
      </span>
      <Comparacao i={i} compacto={!destaque} />
      {pos && <span className="kpi-pos">{pos.texto}</span>}
      <span className="kpi-pe">
        <span>{periodoTela(i.ref)}{provisorio(i) && <em className="prov">provisório</em>}</span>
        <span className="kpi-fonte">{fonteCurta(p, i.fontes[0])}</span>
      </span>
    </Link>
  );
}

/** Duas barras finas: Penedo (azul) contra a referência (cinza), na mesma escala. Só reforça a frase ao lado. */
function ParBarras({ l }: { l: Leitura }) {
  const m = Math.max(Math.abs(l.pen), Math.abs(l.ref)) || 1;
  const w = (v: number) => `${Math.max(3, Math.abs(v) / m * 100)}%`;
  return (
    <span className="leit-barras" aria-hidden>
      <i className="b-pen" style={{ width: w(l.pen) }} />
      <i className="b-ref" style={{ width: w(l.ref) }} />
    </span>
  );
}

export function ItemLeitura({ p, i, l }: { p: Painel; i: Indicador; l: Leitura }) {
  const s = SEV[l.sev], a = ASSUNTOS.find(x => x.id === i.assunto);
  return (
    <li>
      <Link to={`/indicador/${encodeURIComponent(i.id)}`} className={`leit tom-${s.tom}`}>
        <span className="leit-ic"><Icone n={s.icone} t={18} /></span>
        <span className="leit-corpo">
          <b>{tituloLeitura(i, l)}</b>
          <span className="leit-txt">{fraseLeitura(i, l)}</span>
          <span className="leit-tag"><em>{s.rot}</em> {a?.nome}, {fonteCurta(p, i.fontes[0])}</span>
        </span>
        <ParBarras l={l} />
      </Link>
    </li>
  );
}

export const Esqueleto = ({ n = 6 }: { n?: number }) => (
  <div className="grade-kpi" aria-busy="true" aria-label="Carregando os números">
    {Array.from({ length: n }, (_, k) => <div key={k} className="kpi esq" />)}
  </div>
);
