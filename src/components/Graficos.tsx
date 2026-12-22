// Gráficos do painel (skill dataviz): Penedo sempre na cor forte; Alagoas e Brasil em cinza (ênfase, não arco-íris);
// um eixo só; barras a partir do zero; legenda escrita com o último valor; dica ao passar o mouse ou focar.
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { idxRef, Indicador, Painel, periodoTela, serie, valorTela, valorTexto } from "../lib/painel";
import { useCoresGrafico, useTema } from "../lib/tema";

const SERIES = [
  { k: "pen", nome: "Penedo" },
  { k: "rs", nome: "6ª Região de Saúde" },
  { k: "al", nome: "Alagoas" },
  { k: "br", nome: "Brasil" },
] as const;

export function LinhaTempo({ i, altura = 280, regiao = false }: { i: Indicador; altura?: number; regiao?: boolean }) {
  const c = useCoresGrafico();
  const [t] = useTema();
  const cores: Record<string, { cor: string; tr?: string; w: number }> = {
    pen: { cor: c.linha, w: 3 },
    rs: { cor: t === "light" ? "#B57A00" : "#F5B841", w: 2, tr: "2 4" },
    al: { cor: t === "light" ? "#55657E" : "#9DB0CC", w: 2 },
    br: { cor: t === "light" ? "#8391A6" : "#6F85A8", w: 2, tr: "6 4" },
  };
  // a comparação com o estado só faz sentido para taxa; contagem mostra só Penedo
  const usar = SERIES.filter(s => s.k === "pen" || (!i.soma && (s.k !== "rs" || regiao) && serie(i, s.k).length >= 2));
  const pontos = serie(i, "pen").map(({ p }) => {
    const j = i.periodos.indexOf(p), o: Record<string, number | string | null> = { p: periodoTela(p) };
    for (const s of usar) o[s.k] = i[s.k][j] ?? null;
    return o;
  });
  if (pontos.length < 2) return <p className="nota">Ainda não há anos suficientes para desenhar a linha do tempo deste número.</p>;
  const ult = pontos[pontos.length - 1];
  return (
    <figure className="graf">
      <ul className="legenda" aria-label="Legenda">
        {usar.map(s => (
          <li key={s.k}><i style={{ borderTop: `${cores[s.k].w + 1}px ${cores[s.k].tr ? "dashed" : "solid"} ${cores[s.k].cor}` }} />
            {s.nome}<b>{valorTela(i, ult[s.k] as number | null).v}</b></li>
        ))}
      </ul>
      <div style={{ height: altura }}>
        <ResponsiveContainer>
          <LineChart data={pontos} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={c.grade} vertical={false} />
            <XAxis dataKey="p" tick={{ fill: c.eixo, fontSize: 12 }} tickLine={false} axisLine={{ stroke: c.grade }} interval="preserveStartEnd" minTickGap={18} />
            <YAxis tick={{ fill: c.eixo, fontSize: 12 }} tickLine={false} axisLine={false} width={64}
              tickFormatter={v => valorTela(i, v).v} domain={i.un === "nota de 0 a 10" ? [0, 10] : [0, "auto"]} />
            <Tooltip cursor={{ stroke: c.grade, strokeWidth: 2 }}
              contentStyle={{ background: c.fundoTip, border: `1px solid ${c.bordaTip}`, borderRadius: 12, color: c.textoTip, fontSize: 14 }}
              labelStyle={{ fontWeight: 700, marginBottom: 4 }}
              formatter={(v, n) => [valorTexto(i, v as number), SERIES.find(s => s.k === n)?.nome ?? n]} />
            {usar.map(s => (
              <Line key={s.k} dataKey={s.k} name={s.k} stroke={cores[s.k].cor} strokeWidth={cores[s.k].w} strokeDasharray={cores[s.k].tr}
                dot={s.k === "pen" ? { r: 4, fill: cores.pen.cor, stroke: c.fundoTip, strokeWidth: 2 } : false}
                activeDot={{ r: 6 }} connectNulls isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {i.incompletos.length > 0 && <figcaption className="nota">Fica fora da linha o que a fonte ainda não fechou: {i.incompletos.map(x => periodoTela(x)).join(", ")}.</figcaption>}
    </figure>
  );
}

/** Os 102 municípios de Alagoas em ordem, Penedo marcado: mostra a posição sem precisar ler número. */
export function Faixa102({ p, i }: { p: Painel; i: Indicador }) {
  const [foco, setFoco] = useState<number | null>(null);
  if (!i.mun) return null;
  const itens = i.mun.map((v, k) => ({ v, k })).filter((x): x is { v: number; k: number } => x.v != null).sort((a, b) => b.v - a.v);
  if (itens.length < 5) return null;
  const max = Math.max(...itens.map(x => x.v), 0) || 1, W = 100 / itens.length;
  const al = i.al[idxRef(i)];
  const meu = itens.findIndex(x => x.k === p.penedo_idx);
  const f = foco ?? meu;
  return (
    <figure className="faixa" onMouseLeave={() => setFoco(null)}>
      <div className="faixa-area" role="img" aria-label={`Valores dos ${itens.length} municípios de Alagoas, do maior para o menor. Penedo é o ${meu + 1}º.`}>
        {al != null && <span className="faixa-al" style={{ bottom: `${(al / max) * 100}%` }}><small>Alagoas {valorTela(i, al).v}</small></span>}
        {itens.map((x, n) => (
          <span key={x.k} className={`faixa-col${x.k === p.penedo_idx ? " eu" : ""}${n === foco ? " foco" : ""}`}
            style={{ left: `${n * W}%`, width: `${W}%`, height: `${Math.max((x.v / max) * 100, 1)}%` }}
            onMouseEnter={() => setFoco(n)} />
        ))}
      </div>
      <figcaption className="faixa-leg">
        <span>Maior valor</span>
        <b className={f === meu ? "eu" : ""}>{p.municipios[itens[f].k]}: {valorTexto(i, itens[f].v)} · {f + 1}º de {itens.length}</b>
        <span>Menor valor</span>
      </figcaption>
    </figure>
  );
}

/** Penedo e os outros municípios da 6ª Região de Saúde, em barras a partir do zero. */
export function Vizinhos({ p, i }: { p: Painel; i: Indicador }) {
  if (!i.viz) return null;
  const linhas = p.vizinhos.map((nome, k) => ({ nome, v: i.viz![k] })).filter((x): x is { nome: string; v: number } => x.v != null).sort((a, b) => b.v - a.v);
  if (linhas.length < 3) return null;
  const max = Math.max(...linhas.map(x => Math.abs(x.v))) || 1;
  return (
    <ul className="viz" aria-label="Municípios da 6ª Região de Saúde">
      {linhas.map(x => (
        <li key={x.nome} className={x.nome === p.municipio.nome ? "eu" : ""}>
          <span className="viz-nome">{x.nome}</span>
          <span className="viz-trilho"><i style={{ width: `${(Math.abs(x.v) / max) * 100}%` }} /></span>
          <b>{valorTela(i, x.v).v}</b>
        </li>
      ))}
    </ul>
  );
}

/** Um período só (ex.: Censo 2022): Penedo, a região, Alagoas e o Brasil lado a lado, barras a partir do zero. */
export function ComparaBarras({ i }: { i: Indicador }) {
  const k = idxRef(i);
  const linhas = SERIES.map(s => ({ nome: s.nome as string, k: s.k as string, v: i[s.k][k] ?? null })).filter((x): x is { nome: string; k: string; v: number } => x.v != null);
  if (linhas.length < 2) return null;
  const max = Math.max(...linhas.map(x => Math.abs(x.v))) || 1;
  return (
    <ul className="viz viz-grande" aria-label={`Comparação em ${periodoTela(i.ref)}`}>
      {linhas.map(x => (
        <li key={x.k} className={x.k === "pen" ? "eu" : ""}>
          <span className="viz-nome">{x.nome}</span>
          <span className="viz-trilho"><i style={{ width: `${(Math.abs(x.v) / max) * 100}%` }} /></span>
          <b>{valorTela(i, x.v).v}</b>
        </li>
      ))}
    </ul>
  );
}
