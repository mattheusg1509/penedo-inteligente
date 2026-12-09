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
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#F3F6FA" : "#06101F");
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
    ? { linha: "#2F6FE0", area: "#2F6FE0", grade: "rgba(11,26,48,.10)", eixo: "#55657E", ponto: "#B57A00", fundoTip: "#FFFFFF", bordaTip: "rgba(11,26,48,.14)", textoTip: "#0B1A30" }
    : { linha: "#7FB2FF", area: "#3D8BFF", grade: "#1C3457", eixo: "#9DB0CC", ponto: "#F5B841", fundoTip: "#0B1A30", bordaTip: "#1C3457", textoTip: "#EAF0FA" };
}
