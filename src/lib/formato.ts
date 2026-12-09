export const dataBR = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Maceio" });

const nf = (min: number, max: number) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: min, maximumFractionDigits: max });

/** Formata o valor; reais grandes viram "R$ 1,16 bi" / "R$ 451,6 mi". Nulo vira traço (ausente não é zero). */
export function fmt(v: number | null | undefined, formato: string = "dec1"): string {
  if (v == null || !isFinite(v)) return "—";
  if (formato === "brl") {
    const a = Math.abs(v);
    if (a >= 1e9) return "R$ " + nf(2, 2).format(v / 1e9) + " bi";
    if (a >= 1e6) return "R$ " + nf(1, 1).format(v / 1e6) + " mi";
    return "R$ " + nf(2, 2).format(v);
  }
  if (formato === "int") return nf(0, 0).format(v);
  if (formato === "dec2") return nf(2, 2).format(v);
  if (formato === "auto") return nf(0, 2).format(v);
  return nf(0, 1).format(v);
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** '2026-03-01' -> 'mar/26' ; '2025' -> '2025' */
export function periodoCurto(p: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(p);
  return m ? `${MESES[Number(m[2]) - 1]}/${m[1].slice(2)}` : p;
}
