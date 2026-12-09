// Componentes-base do Penedo Inteligente.
// Efeitos da Biblioteca de Efeitos do Diego: Reveal (com fix de load), stagger, count-up easeOutExpo,
// progress fill, pulse dot, mouse spotlight em card, stroke-dashoffset em sparkline. Rodam sempre (sem gate de reduced-motion).
import { CSSProperties, ElementType, MouseEvent, ReactNode, useEffect, useRef, useState } from "react";
import { IndicadorPublico, SELOS, SeloId, fonte } from "../data/catalogo";
import { dataBR, fmt } from "../lib/formato";

/** Observa a entrada na tela por três caminhos: IntersectionObserver, checagem no 1º frame e
 *  checagem por relógio + scroll (getBoundingClientRect e setTimeout funcionam mesmo com aba oculta
 *  ou preview congelado, quando IO e rAF não disparam). Lição 2 da Biblioteca de Efeitos + ambiente-windows. */
function aoEntrar(el: Element, cb: () => void, margem = 0) {
  let feito = false;
  // "entrou ou já passou": cobre rolagem rápida e salto por âncora
  const naTela = () => el.getBoundingClientRect().top < innerHeight - margem;
  const disparar = () => { if (feito) return; feito = true; limpar(); cb(); };
  const checar = () => { if (naTela()) disparar(); };
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) disparar(); }, { rootMargin: `0px 0px -${margem}px 0px`, threshold: 0.01 }) : null;
  io?.observe(el);
  const raf = requestAnimationFrame(checar);
  const iv = setInterval(checar, 800);
  addEventListener("scroll", checar, { passive: true }); addEventListener("resize", checar);
  function limpar() { io?.disconnect(); cancelAnimationFrame(raf); clearInterval(iv); removeEventListener("scroll", checar); removeEventListener("resize", checar); }
  if (!io) disparar();
  return limpar;
}

/** Reveal on scroll — porte de componentes/reactbits/Reveal.jsx, com o detector de motor parado. */
export function Reveal({ as: Tag = "div", delay = 0, className = "", style, children, ...rest }:
  { as?: ElementType; delay?: number; className?: string; style?: CSSProperties; children: ReactNode; [k: string]: unknown }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => { const el = ref.current; if (!el || shown) return; return aoEntrar(el, () => setShown(true), 40); }, [shown]);
  return <Tag ref={ref} className={`reveal${shown ? " in" : ""} ${className}`} style={delay ? { ...style, transitionDelay: `${delay}ms` } : style} {...rest}>{children}</Tag>;
}

/** Hook: dispara uma vez quando o elemento entra na tela. */
export function useEmTela<T extends Element>() {
  const ref = useRef<T>(null); const [vis, setVis] = useState(false);
  useEffect(() => { const el = ref.current; if (!el || vis) return; return aoEntrar(el, () => setVis(true), 30); }, [vis]);
  return [ref, vis] as const;
}

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Count-up 0 → valor em 1,6 s com easeOutExpo ao entrar na tela. O valor final é sempre o exato. */
export function CountUp({ valor, formato = "dec1", duracao = 1600 }: { valor: number; formato?: string; duracao?: number }) {
  const [ref, vis] = useEmTela<HTMLSpanElement>();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!vis) return;
    let raf = 0; const t0 = performance.now();
    const passo = (t: number) => { const k = easeOutExpo((t - t0) / duracao); setV(valor * k); if (k < 1) raf = requestAnimationFrame(passo); };
    raf = requestAnimationFrame(passo);
    const fim = setTimeout(() => setV(valor), duracao + 400); // garante o número exato mesmo sem rAF
    return () => { cancelAnimationFrame(raf); clearTimeout(fim); };
  }, [vis, valor, duracao]);
  // leitor de tela recebe sempre o valor exato; a animação é só visual
  return <span ref={ref} className="num" aria-label={fmt(valor, formato)}><span aria-hidden>{fmt(vis ? v : 0, formato)}</span></span>;
}

/** Barra que preenche ao entrar na tela (progress fill on viewport). */
export function Barra({ pct, cor = "var(--azul)", rotulo }: { pct: number; cor?: string; rotulo?: string }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  return (
    <div ref={ref} className="barra" role="img" aria-label={rotulo}>
      <i style={{ width: vis ? `${Math.max(2, Math.min(100, pct))}%` : "0%", background: cor }} />
    </div>
  );
}

export const PulseDot = ({ cor = "var(--verde)" }: { cor?: string }) => <span className="pulse" style={{ ["--c" as string]: cor }} aria-hidden />;

/** Card com mouse spotlight (gradiente radial segue o cursor; CSS lê --mx/--my). */
export function Spot({ as: Tag = "div", className = "", children, ...rest }: { as?: ElementType; className?: string; children: ReactNode; [k: string]: unknown }) {
  const mover = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return <Tag className={`spot ${className}`} onMouseMove={mover} {...rest}>{children}</Tag>;
}

export function Selo({ id }: { id: SeloId }) {
  return <span className={`selo selo-${id}`} title={SELOS[id].explica}>{SELOS[id].curto}</span>;
}

/** Sparkline em SVG com desenho por stroke-dashoffset ao entrar na tela. */
export function Sparkline({ serie, cor = "var(--azul-tx)", altura = 36 }: { serie: [string, number][]; cor?: string; altura?: number }) {
  const [ref, vis] = useEmTela<SVGSVGElement>();
  if (serie.length < 2) return null;
  const W = 120, H = altura, vs = serie.map(s => s[1]);
  // escala honesta: variação pequena (ex.: 6 pessoas em 60 mil) não pode parecer queda grande;
  // a janela vertical cobre no mínimo 10% do valor médio.
  const media = vs.reduce((s, v) => s + v, 0) / vs.length;
  const dy = Math.max(Math.max(...vs) - Math.min(...vs), Math.abs(media) * 0.1) || 1;
  const lo = (Math.max(...vs) + Math.min(...vs)) / 2 - dy / 2;
  const pts = vs.map((v, i) => [(i / (vs.length - 1)) * (W - 4) + 2, H - 3 - ((v - lo) / dy) * (H - 6)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
  const [ux, uy] = pts[pts.length - 1];
  return (
    <svg ref={ref} className={`spark${vis ? " on" : ""}`} viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden>
      <path d={d} fill="none" stroke={cor} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" pathLength={1} />
      <circle cx={ux} cy={uy} r="2.6" fill={cor} />
    </svg>
  );
}

/** Rodapé de fonte: fonte · período · coleta. Nenhum número vai à tela sem isso. */
export function RodapeFonte({ fonteId, periodo, coletado }: { fonteId: string; periodo: string; coletado?: string }) {
  const f = fonte(fonteId);
  return (
    <p className="rodape-fonte">
      {f?.link ? <a href={f.link} target="_blank" rel="noreferrer">{f.orgao} · {f.nome}</a> : <span>{f?.orgao ?? fonteId}</span>}
      <span> · ref. {periodo}</span>{coletado && <span> · coletado em {dataBR(coletado)}</span>}
    </p>
  );
}

/** Cartão de indicador público. */
export function CartaoIndicador({ ind, delay = 0 }: { ind: IndicadorPublico; delay?: number }) {
  const c = ind.comparador;
  let leitura: string | null = null;
  if (c && ind.maior_e_melhor !== undefined && c.periodo === ind.periodo) {
    const melhor = ind.maior_e_melhor ? ind.valor > c.valor : ind.valor < c.valor;
    leitura = ind.valor === c.valor ? "igual a Alagoas" : melhor ? "melhor que Alagoas" : "pior que Alagoas";
  }
  const maxComp = c ? Math.max(ind.valor, c.valor) : 0;
  return (
    <Reveal delay={delay}>
      <Spot as="article" className="cartao-ind">
        <header><span className="area-tag">{ind.nome}</span><Selo id={ind.selo} /></header>
        <div className="valor-linha">
          <b className="valor">{ind.formato === "brl" ? fmt(ind.valor, "brl") : <CountUp valor={ind.valor} formato={ind.formato} />}</b>
          {ind.formato !== "brl" && <span className="unid">{ind.unidade}</span>}
        </div>
        <div className="meio">
          <span className="periodo">{ind.periodo}</span>
          <Sparkline serie={ind.serie} cor={ind.maior_e_melhor === false ? "var(--ambar)" : "var(--azul-tx)"} />
        </div>
        {c && (
          <div className="comp">
            <div className="comp-l"><span>Penedo</span><Barra pct={(ind.valor / maxComp) * 100} rotulo={`Penedo ${fmt(ind.valor, ind.formato)}`} /><em>{fmt(ind.valor, ind.formato)}</em></div>
            <div className="comp-l"><span>Alagoas</span><Barra pct={(c.valor / maxComp) * 100} cor="var(--neutro)" rotulo={`Alagoas ${fmt(c.valor, ind.formato)}`} /><em>{fmt(c.valor, ind.formato)}</em></div>
            {leitura ? <p className={`leitura ${leitura.startsWith("melhor") ? "bom" : leitura.startsWith("pior") ? "ruim" : ""}`}>{leitura} em {c.periodo}</p>
              : c.periodo !== ind.periodo && <p className="leitura">Alagoas com dado de {c.periodo}: comparar com cautela</p>}
          </div>
        )}
        {ind.aviso && <p className="aviso">{ind.aviso}</p>}
        <details>
          <summary>Como ler</summary>
          <p>{ind.o_que_mede}</p>
          {ind.conta && <p><b>Conta:</b> {ind.conta}</p>}
          {ind.ressalva && <p><b>Atenção:</b> {ind.ressalva}</p>}
        </details>
        <RodapeFonte fonteId={ind.fonte} periodo={ind.periodo} coletado={ind.coletado_em} />
      </Spot>
    </Reveal>
  );
}

export function CabecalhoPagina({ titulo, sub, acoes }: { titulo: string; sub?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="cab-pagina">
      <div><h1>{titulo}</h1>{sub && <p className="sub">{sub}</p>}</div>
      {acoes && <div className="acoes">{acoes}</div>}
    </div>
  );
}

const P: Record<string, string> = {
  painel: "M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z",
  mapa: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",
  cruz: "M4 20V4M4 20h16M8 15l3-4 3 2 5-6",
  lancar: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z",
  usuarios: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  sair: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  livro: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
  seta: "M5 12h14M13 6l6 6-6 6",
  fora: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3",
  cadeado: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01",
  globo: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
};
export const Icone = ({ n, t = 18 }: { n: keyof typeof P | string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
);

/** Marca: ponto no meandro do rio (Penedo, à margem do São Francisco). */
export const Marca = ({ t = 34 }: { t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 40 40" aria-hidden className="marca">
    <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#mg)" />
    <path d="M7 27c5-6 9 2 14-4s8 0 12-5" fill="none" stroke="#06101F" strokeWidth="3" strokeLinecap="round" />
    <circle cx="21" cy="13" r="4.2" fill="#06101F" />
    <defs><linearGradient id="mg" x1="0" y1="0" x2="40" y2="40"><stop offset="0" stopColor="#7FB2FF" /><stop offset="1" stopColor="#F5B841" /></linearGradient></defs>
  </svg>
);
