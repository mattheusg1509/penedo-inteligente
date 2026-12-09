// Cartão de resposta: pergunta em linguagem comum → número grande → desenho → sinal → explicação → fonte.
// Desenhos seguem a skill de dataviz: uma cor para Penedo, cinza para a referência, rótulo direto,
// dica ao passar o mouse ou focar com o teclado, barras sempre partindo do zero.
import { IndicadorPublico, publicos } from "../data/catalogo";
import { HISTORIAS, sinal } from "../data/historias";
import { fmt } from "../lib/formato";
import Contorno from "./Contorno";
import { CountUp, Icone, RodapeFonte, Selo, useEmTela } from "./ui";

const n = (v: number, casas = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** "60.183" anima com count-up; "R$ 1,16 bilhão" fica como texto. O valor final é sempre o exibido. */
function NumeroGrande({ texto }: { texto: string }) {
  if (!/^[\d.,]+$/.test(texto)) return <>{texto}</>;
  const casas = texto.includes(",") ? texto.split(",")[1].length : 0;
  const v = Number(texto.replace(/\./g, "").replace(",", "."));
  return <CountUp valor={v} formato={casas === 0 ? "int" : casas === 1 ? "dec1" : "dec2"} />;
}

/** Formato curto para rótulos de coluna. */
function curto(v: number, formato: string) {
  if (formato === "brl") return v >= 1e9 ? `R$ ${n(v / 1e9, 2)} bi` : v >= 1e6 ? `R$ ${n(v / 1e6, 0)} mi` : `R$ ${n(v)}`;
  return fmt(v, formato);
}

function Bonecos({ i }: { i: IndicadorPublico }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  const cada = i.valor / 10;
  const rot = cada >= 1000 ? `${n(Math.round(cada / 1000))} mil` : n(cada);
  return (
    <div ref={ref} className={`vis${vis ? " on" : ""}`}>
      <div className="bonecos" role="img" aria-label={`10 bonecos, cada um representa cerca de ${rot} pessoas`}>
        {Array.from({ length: 10 }, (_, k) => (
          <svg key={k} viewBox="0 0 24 24" style={{ transitionDelay: `${k * 70}ms` }} aria-hidden><circle cx="12" cy="6" r="4" fill="currentColor" /><path d="M4 22v-3a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3z" fill="currentColor" /></svg>
        ))}
      </div>
      <p className="vis-leg">Cada boneco representa cerca de {rot} pessoas.</p>
    </div>
  );
}

function Quadradinhos({ i }: { i: IndicadorPublico }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  const cheios = Math.round(i.valor);
  return (
    <div ref={ref} className={`vis${vis ? " on" : ""}`}>
      <div className="quadros" role="img" aria-label={`${cheios} de 100 quadradinhos pintados`}>
        {Array.from({ length: 100 }, (_, k) => <i key={k} className={k < cheios ? "c" : ""} style={{ transitionDelay: `${k * 12}ms` }} />)}
      </div>
      <p className="vis-leg">Cada quadradinho é uma pessoa em cada 100. {cheios} estão pintados.</p>
    </div>
  );
}

function Comparar({ i }: { i: IndicadorPublico }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  const c = i.comparador; if (!c) return null;
  const p = c.valor_penedo ?? i.valor, max = Math.max(p, c.valor) || 1;
  const linhas: [string, number, string][] = [["Penedo", p, "var(--pri-fill)"], ["Alagoas", c.valor, "var(--neutro)"]];
  return (
    <div ref={ref} className="vis">
      <p className="vis-leg">Penedo e Alagoas em {c.periodo}:</p>
      <div className="compara">
        {linhas.map(([nome, v, cor]) => (
          <div className="compara-l" key={nome}>
            <span>{nome}</span>
            <div className="barra" role="img" aria-label={`${nome}: ${fmt(v, i.formato)} ${i.unidade}`}><i style={{ width: vis ? `${(v / max) * 100}%` : "0%", background: cor }} /></div>
            <em>{fmt(v, i.formato)}</em>
          </div>
        ))}
      </div>
    </div>
  );
}

function Regua({ i }: { i: IndicadorPublico }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  const c = i.comparador && i.comparador.periodo === i.periodo ? i.comparador : null;
  const ult = i.serie.slice(-4);
  return (
    <div ref={ref} className="vis">
      <div className="regua" role="img" aria-label={`Penedo ${fmt(i.valor, "dec1")} numa escala de 0 a 10${c ? `; Alagoas ${fmt(c.valor, "dec1")}` : ""}`}>
        <span className="regua-marca cima" style={{ left: `${vis ? i.valor * 10 : 0}%` }}><b>Penedo {fmt(i.valor, "dec1")}</b><Icone n="baixo" t={14} /></span>
        <div className="regua-trilho"><i style={{ width: vis ? `${i.valor * 10}%` : "0%" }} /></div>
        {c && <span className="regua-marca baixo" style={{ left: `${vis ? c.valor * 10 : 0}%` }}>Alagoas {fmt(c.valor, "dec1")}</span>}
      </div>
      <div className="regua-esc" aria-hidden><span>0</span><span>5</span><span>10</span></div>
      {ult.length > 1 && <p className="evolucao">Ao longo dos anos: {ult.map(([p, v]) => <span key={p}>{p}: <b>{fmt(v, "dec1")}</b></span>)}</p>}
    </div>
  );
}

function Colunas({ i, semanas = false }: { i: IndicadorPublico; semanas?: boolean }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  const s = semanas ? i.serie : i.serie.slice(-8);
  if (s.length < 2) return null;
  const max = Math.max(...s.map(x => x[1])) || 1;
  const fmtV = (v: number) => (i.formato === "brl" ? curto(v, "brl") : fmt(v, i.formato));
  return (
    <div ref={ref} className="vis">
      <div className={`colunas${semanas ? " finas" : ""}`} role="list" aria-label={semanas ? "Casos por semana" : "Valor por ano"}>
        {s.map(([p, v], k) => {
          const ult = k === s.length - 1;
          const h = (v / max) * 100;
          return (
            <div key={p} className={`col${ult ? " ult" : ""}`} tabIndex={0} role="listitem" aria-label={`${p}: ${fmtV(v)}${semanas ? " casos" : ""}`}>
              {ult && !semanas && <span className="rot" style={{ bottom: `calc(${vis ? h : 0}% + 24px)` }}>{curto(v, i.formato)}</span>}
              <span className="dica">{p}: {fmtV(v)}{semanas ? " casos" : ""}</span>
              <i style={{ height: vis ? `${Math.max(h, v > 0 ? 2 : 0)}%` : "0%", transitionDelay: `${k * 50}ms` }} />
              <small>{semanas ? p.replace("SE ", "sem. ") : p}</small>
            </div>
          );
        })}
      </div>
      <p className="vis-leg">
        {semanas ? `Cada barra é uma semana (últimas ${s.length}). Passe o mouse ou toque para ver o número.`
          : `Cada coluna é um ano. Passe o mouse ou toque para ver o valor.${i.formato === "brl" ? " Valores sem descontar a inflação." : ""}`}
      </p>
    </div>
  );
}

function Territorio({ i }: { i: IndicadorPublico }) {
  const campos = Math.round((i.valor * 1e6) / (105 * 68) / 1000); // km² → m², ÷ campo oficial de 105 m × 68 m
  return (
    <div className="vis">
      {publicos.malha && <Contorno geo={publicos.malha} w={460} h={260} grade={false} />}
      <p className="extra"><Icone n="campo" t={22} /><span>Cerca de {campos} mil campos de futebol<small>Conta: área do município ÷ área de um campo oficial (105 m × 68 m).</small></span></p>
    </div>
  );
}

export default function CartaoResposta({ ind, className = "" }: { ind: IndicadorPublico; className?: string }) {
  const h = HISTORIAS[ind.id];
  if (!h) return null;
  const r = h.resposta(ind);
  const s = sinal(ind);
  const visual = {
    bonecos: <Bonecos i={ind} />, quadradinhos: <Quadradinhos i={ind} />, comparar: <Comparar i={ind} />, regua: <Regua i={ind} />,
    colunas: <Colunas i={ind} />, semanas: <Colunas i={ind} semanas />, contorno: <Territorio i={ind} />, linha: null, nenhum: null,
  }[h.visual];
  return (
    <article className={`resp ${className}`}>
      <h4 className="resp-perg">{h.pergunta}</h4>
      <div>
        <p className="resp-num"><b><NumeroGrande texto={r.grande} /></b>{r.unidade && <span>{r.unidade}</span>}</p>
        <p className="resp-frase">{h.frase(ind)}</p>
      </div>
      {s && (
        <div>
          <p className={`sinal sinal-${s.tipo}`}><i aria-hidden>{s.tipo === "bom" ? "✓" : s.tipo === "atencao" ? "!" : "="}</i>{s.texto}</p>
          <p className="sinal-det">{s.detalhe}</p>
        </div>
      )}
      {visual}
      {ind.extras?.map(e => (
        <p className="extra" key={e.texto}><Icone n="calc" t={20} /><span>{e.texto}<small>Conta: {e.conta}</small></span></p>
      ))}
      {ind.aviso && <p className="aviso">{ind.aviso}</p>}
      <details className="entenda">
        <summary>Entenda este número</summary>
        <p>{h.entenda}</p>
        {ind.conta && <p><b>Como é calculado:</b> {ind.conta}</p>}
        {ind.ressalva && <p><b>Atenção:</b> {ind.ressalva}</p>}
      </details>
      <div className="fonte-linha"><Selo id={ind.selo} /><RodapeFonte fonteId={ind.fonte} periodo={ind.periodo} coletado={ind.coletado_em} /></div>
    </article>
  );
}
