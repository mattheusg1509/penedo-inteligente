// Porte em TypeScript do componente canônico da Biblioteca de Efeitos (componentes/ScrollStepper.jsx),
// validado em produção: passo ativo = o mais perto do centro da tela (Lição 4), um contexto de scroll só (Lição 3).
import { useEffect, useRef, useState } from "react";

export default function ScrollStepper({ passos }: { passos: { titulo: string; texto: string }[] }) {
  const [ativo, setAtivo] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const calcular = () => {
      raf = 0;
      const itens = ref.current?.querySelectorAll(".step");
      if (!itens?.length) return;
      const meio = innerHeight * 0.5;
      let melhor = 0, dist = Infinity;
      itens.forEach((el, i) => { const r = el.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - meio); if (d < dist) { dist = d; melhor = i; } });
      setAtivo(melhor);
    };
    const aoRolar = () => { if (!raf) raf = requestAnimationFrame(calcular); };
    addEventListener("scroll", aoRolar, { passive: true }); addEventListener("resize", aoRolar, { passive: true }); addEventListener("load", calcular);
    const iv = setInterval(calcular, 1000); // rede de segurança para aba oculta/preview congelado (rAF parado)
    requestAnimationFrame(() => requestAnimationFrame(calcular));
    return () => { removeEventListener("scroll", aoRolar); removeEventListener("resize", aoRolar); removeEventListener("load", calcular); clearInterval(iv); if (raf) cancelAnimationFrame(raf); };
  }, [passos.length]);
  const progresso = passos.length > 1 ? (ativo / (passos.length - 1)) * 100 : 0;
  return (
    <div className="stepper-wrap" ref={ref}>
      <div className="stepper-rail" aria-hidden><div className="stepper-fill" style={{ height: `${progresso}%` }} /></div>
      <ol className="stepper">
        {passos.map((p, i) => (
          <li key={i} className={"step" + (i < ativo ? " done" : "") + (i === ativo ? " active" : "")}>
            <span className="step-node" aria-hidden />
            <p className="step-k">PASSO {i + 1}</p>
            <h3>{p.titulo}</h3>
            <p className="step-text">{p.texto}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
