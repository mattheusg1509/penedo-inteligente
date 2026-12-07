type Ring = number[][];
export function rings(g: any): Ring[] {
  if (!g) return [];
  if (g.type === "FeatureCollection") return g.features.flatMap((f: any) => rings(f.geometry));
  if (g.type === "Feature") return rings(g.geometry);
  if (g.type === "Polygon") return g.coordinates as Ring[];
  if (g.type === "MultiPolygon") return (g.coordinates as Ring[][]).flat();
  return [];
}
export function projector(rs: Ring[], w: number, h: number, pad = 16) {
  const pts = rs.flat(); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
  return (lon: number, lat: number): [number, number] => [pad + (lon - x0) * k, h - pad - (lat - y0) * k];
}
export const pearson = (a: number[], b: number[]) => {
  const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
  const num = a.reduce((s, v, i) => s + (v - ma) * (b[i] - mb), 0);
  const den = Math.sqrt(a.reduce((s, v) => s + (v - ma) ** 2, 0) * b.reduce((s, v) => s + (v - mb) ** 2, 0));
  return den === 0 ? 0 : num / den;
};
