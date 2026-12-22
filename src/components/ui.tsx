// Componentes-base do Penedo Inteligente.
// Efeitos da Biblioteca de Efeitos do Diego: Reveal (com fix de load), stagger, count-up easeOutExpo,
// progress fill, pulse dot, mouse spotlight em card, stroke-dashoffset em sparkline. Rodam sempre (sem gate de reduced-motion).
import { CSSProperties, ElementType, MouseEvent, ReactNode, useEffect, useRef, useState } from "react";
import { SELOS, SeloId, fonte } from "../data/catalogo";
import { useTema } from "../lib/tema";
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
export function Barra({ pct, cor = "var(--pri-fill)", rotulo }: { pct: number; cor?: string; rotulo?: string }) {
  const [ref, vis] = useEmTela<HTMLDivElement>();
  return (
    <div ref={ref} className="barra" role="img" aria-label={rotulo}>
      <i style={{ width: vis ? `${Math.max(2, Math.min(100, pct))}%` : "0%", background: cor }} />
    </div>
  );
}

export const PulseDot = ({ cor = "var(--verde-fill)" }: { cor?: string }) => <span className="pulse" style={{ ["--c" as string]: cor }} aria-hidden />;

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
export function Sparkline({ serie, cor = "var(--pri-marca)", altura = 36 }: { serie: [string, number][]; cor?: string; altura?: number }) {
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
      <span> · {/^\d/.test(periodo) ? `dado de ${periodo}` : periodo}</span>{coletado && <span> · atualizado em {dataBR(coletado)}</span>}
    </p>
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
  pessoas: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  economia: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6",
  cofre: "M4 7h16v13H4zM4 7l2-3h12l2 3M12 11v5M9.5 13.5h5",
  educacao: "M22 9 12 4 2 9l10 5 10-5zM6 11v5c3 2 9 2 12 0v-5",
  saude: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8zM9 12h2v-2h2v2h2v2h-2v2h-2v-2H9z",
  sol: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  lua: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  calc: "M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2",
  campo: "M3 5h18v14H3zM12 5v14M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 9h3v6H3M21 9h-3v6h3",
  baixo: "M12 5v14M6 13l6 6 6-6",
  mao: "M11 14h2a2 2 0 0 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16M7 20l1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.8-2.9l-4.2 3.9M2 15l6 6M19.5 8.5a2.5 2.5 0 0 0-3.5-3.5L15 6l-1-1a2.5 2.5 0 0 0-3.5 3.5L15 13z",
  gota: "M12 2.7s-6.5 7.1-6.5 11.8a6.5 6.5 0 0 0 13 0C18.5 9.8 12 2.7 12 2.7z",
  alerta: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01",
  ok: "M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3",
  sobe: "M22 7 13.5 15.5l-5-5L2 17M16 7h6v6",
  desce: "M22 17 13.5 8.5l-5 5L2 7M16 17h6v-6",
  busca: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  lista: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
};
export const Icone = ({ n, t = 18 }: { n: keyof typeof P | string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
);

/** Botão de tema com texto escrito ("Modo claro"/"Modo escuro"): ícone sozinho confunde quem não usa muito computador. */
export function BotaoTema() {
  const [t, setT] = useTema();
  const proximo = t === "light" ? "dark" : "light";
  return (
    <button type="button" className="tema-btn" onClick={() => setT(proximo)} aria-label={`Mudar para o modo ${proximo === "dark" ? "escuro" : "claro"}`}>
      <Icone n={t === "light" ? "lua" : "sol"} /><span>{proximo === "dark" ? "Modo escuro" : "Modo claro"}</span>
    </button>
  );
}

/** Marca: ponto no meandro do rio (Penedo, à margem do São Francisco). */
export const Marca = ({ t = 34 }: { t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 40 40" aria-hidden className="marca">
    <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#mg)" />
    <path d="M7 27c5-6 9 2 14-4s8 0 12-5" fill="none" stroke="#06101F" strokeWidth="3" strokeLinecap="round" />
    <circle cx="21" cy="13" r="4.2" fill="#06101F" />
    <defs><linearGradient id="mg" x1="0" y1="0" x2="40" y2="40"><stop offset="0" stopColor="#7FB2FF" /><stop offset="1" stopColor="#F5B841" /></linearGradient></defs>
  </svg>
);
