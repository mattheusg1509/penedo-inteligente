// Contorno oficial do município (IBGE Malhas) desenhado em SVG, com animação de traço (stroke-dashoffset).
import { ReactNode, useMemo } from "react";
import { projector, rings } from "../lib/geo";
import { useEmTela } from "./ui";

export interface Ponto { id: number | string; lon: number; lat: number; r?: number; rotulo?: string; ativo?: boolean; onClick?: () => void }

export default function Contorno({ geo, w = 560, h = 440, pontos = [], grade = true, azulejo = false, children }:
  { geo: unknown; w?: number; h?: number; pontos?: Ponto[]; grade?: boolean; azulejo?: boolean; children?: ReactNode }) {
  const [ref, vis] = useEmTela<SVGSVGElement>();
  const rs = useMemo(() => rings(geo), [geo]);
  const proj = useMemo(() => (rs.length ? projector(rs, w, h, 24) : null), [rs, w, h]);
  if (!proj) return null;
  const d = rs.map(r => r.map((p, j) => { const [x, y] = proj(p[0], p[1]); return (j ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }).join("") + "Z").join("");
  return (
    <svg ref={ref} className={`contorno${vis ? " on" : ""}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Contorno do município de Penedo (IBGE)">
      {grade && <defs><pattern id="grade" width="28" height="28" patternUnits="userSpaceOnUse"><path className="c-grade" d="M28 0H0V28" fill="none" /></pattern></defs>}
      {grade && <rect width={w} height={h} fill="url(#grade)" />}
      {azulejo && (
        <defs>
          {/* azulejo: quadrifólio dentro do quadrado, como nas fachadas e igrejas do centro histórico */}
          <pattern id="azulejo" width="34" height="34" patternUnits="userSpaceOnUse">
            <path className="c-az" d="M0 0h34v34H0zM17 3c5 6 8 9 14 14-6 5-9 8-14 14-5-6-8-9-14-14 6-5 9-8 14-14z" />
            <circle className="c-az" cx="17" cy="17" r="4.5" />
            <path className="c-az" d="M0 6a6 6 0 0 0 6-6M28 0a6 6 0 0 0 6 6M34 28a6 6 0 0 0-6 6M6 34a6 6 0 0 0-6-6" />
          </pattern>
        </defs>
      )}
      <path className="c-fill" d={d} />
      {azulejo && <path d={d} fill="url(#azulejo)" />}
      <path className="c-traco" d={d} pathLength={1} />
      {pontos.map(p => {
        const [x, y] = proj(p.lon, p.lat);
        return (
          <g key={p.id} className={`c-ponto${p.ativo ? " ativo" : ""}`} onClick={p.onClick} tabIndex={p.onClick ? 0 : undefined}
            onKeyDown={e => { if (p.onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); p.onClick(); } }}>
            <circle cx={x} cy={y} r={p.r ?? 5} />
            {p.rotulo && <text x={x} y={y - (p.r ?? 5) - 5} textAnchor="middle">{p.rotulo}</text>}
          </g>
        );
      })}
      {children}
    </svg>
  );
}
