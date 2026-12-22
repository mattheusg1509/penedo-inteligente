// Tema claro/escuro. O script síncrono em index.html aplica o tema antes da primeira pintura (sem piscar);
// aqui fica a API usada pelo React. Chave única: "penedo.tema". Evento: "penedo:tema".
import { useEffect, useState } from "react";

export type TemaCor = "light" | "dark";
const CHAVE = "penedo.tema";

export function temaAtual(): TemaCor {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function aplicarTema(t: TemaCor, persistir = true) {
  const root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#F4F6FA" : "#070F22");
  if (persistir) { try { localStorage.setItem(CHAVE, t); } catch { /* modo privado */ } }
  window.dispatchEvent(new CustomEvent("penedo:tema", { detail: t }));
}

export function useTema() {
  const [t, setT] = useState<TemaCor>(temaAtual);
  useEffect(() => {
    const f = () => setT(temaAtual());
    addEventListener("penedo:tema", f);
    return () => removeEventListener("penedo:tema", f);
  }, []);
  return [t, (novo: TemaCor) => aplicarTema(novo)] as const;
}

/** Cores para bibliotecas que pintam por JS (Recharts): CSS não alcança atributos SVG fixos. */
export function useCoresGrafico() {
  const [t] = useTema();
  return t === "light"
    ? { linha: "#1F4FBF", area: "#1F4FBF", grade: "rgba(14,26,51,.09)", eixo: "#55617A", ponto: "#855600", fundoTip: "#FFFFFF", bordaTip: "#C3CCDC", textoTip: "#0E1A33" }
    : { linha: "#8FB6FF", area: "#3B73E6", grade: "rgba(160,185,235,.14)", eixo: "#A4B2CF", ponto: "#F0B233", fundoTip: "#0D1A36", bordaTip: "rgba(160,185,235,.28)", textoTip: "#EDF1FA" };
}
