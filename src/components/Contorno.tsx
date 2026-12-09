// Contorno oficial do município (IBGE Malhas) desenhado em SVG, com animação de traço (stroke-dashoffset).
import { ReactNode, useMemo } from "react";
import { projector, rings } from "../lib/geo";
import { useEmTela } from "./ui";

export interface Ponto { id: number | string; lon: number; lat: number; r?: number; rotulo?: string; ativo?: boolean; onClick?: () => void }

export default function Contorno({ geo, w = 560, h = 440, pontos = [], grade = true, children }:
  { geo: unknown; w?: number; h?: number; pontos?: Ponto[]; grade?: boolean; children?: ReactNode }) {
  const [ref, vis] = useEmTela<SVGSVGElement>();
  const rs = useMemo(() => rings(geo), [geo]);
  const proj = useMemo(() => (rs.length ? projector(rs, w, h, 24) : null), [rs, w, h]);
  if (!proj) return null;
  const d = rs.map(r => r.map((p, j) => { const [x, y] = proj(p[0], p[1]); return (j ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }).join("") + "Z").join("");
  return (
    <svg ref={ref} className={`contorno${vis ? " on" : ""}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Contorno do município de Penedo (IBGE)">
      {grade && <defs><pattern id="grade" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="rgba(127,178,255,.07)" /></pattern></defs>}
      {grade && <rect width={w} height={h} fill="url(#grade)" />}
      <path className="c-fill" d={d} />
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
