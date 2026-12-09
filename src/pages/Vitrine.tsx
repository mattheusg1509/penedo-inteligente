// Página pública: feita para quem não lida com dados no dia a dia.
// 1) o retrato da cidade em 3 números  2) escolha um assunto  3) cada pergunta respondida com número + desenho + explicação
// 4) como os números chegam aqui  5) o que significa cada etiqueta. Toda resposta mostra a fonte e a data.
import { KeyboardEvent, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import LayoutPublico from "../components/LayoutPublico";
import Contorno from "../components/Contorno";
import CartaoResposta from "../components/Resposta";
import ScrollStepper from "../components/ScrollStepper";
import { SELOS, SeloId, publicos } from "../data/catalogo";
import { TEMAS, indicadoresDo } from "../data/historias";
import { dataBR, fmt } from "../lib/formato";
import { CountUp, Icone, PulseDot, Reveal } from "../components/ui";
import { useAuth } from "../auth";

const ind = (id: string) => publicos.indicadores.find(i => i.id === id);

const PASSOS = [
  { titulo: "Buscamos os números nos sites oficiais", texto: "Um programa visita o IBGE, o Ministério da Saúde, o Tesouro Nacional e outras fontes públicas e copia os números de Penedo. Ninguém digita nada à mão." },
  { titulo: "Conferimos antes de mostrar", texto: "Se uma fonte sai do ar, o último número bom continua na tela com um aviso. Número que não existe aparece como “—”, nunca como zero." },
  { titulo: "Explicamos com desenho", texto: "Cada número vira uma pergunta simples, com um desenho e uma explicação sem palavras técnicas." },
  { titulo: "Mostramos de onde veio", texto: "Embaixo de cada número fica a fonte, o ano a que ele se refere e o dia em que foi buscado. Qualquer pessoa pode conferir no site original." },
];

export default function Vitrine() {
  const { profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const atual = TEMAS.find(t => t.id === params.get("assunto")) ?? TEMAS[0];
  const idx = TEMAS.indexOf(atual);
  const abasRef = useRef<HTMLDivElement>(null);
  const escolher = (k: number, focar = false) => {
    const t = TEMAS[(k + TEMAS.length) % TEMAS.length];
    setParams(p => { p.set("assunto", t.id); return p; }, { replace: true, preventScrollReset: true });
    if (focar) abasRef.current?.querySelector<HTMLButtonElement>(`#aba-${t.id}`)?.focus();
  };
  // Padrão ARIA de abas: setas mudam de assunto, Home/End vão ao primeiro e ao último
  const teclas = (e: KeyboardEvent) => {
    const mapa: Record<string, number> = { ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: TEMAS.length - 1 };
    if (e.key in mapa) { e.preventDefault(); escolher(mapa[e.key], true); }
  };
  const pop = ind("pop_estimada"), km = ind("area"), rec = ind("receitas");
  const selosUsados = [...new Set(publicos.indicadores.map(i => i.selo))] as SeloId[];

  return (
    <LayoutPublico>
      <section className="inicio">
        <div className="inicio-fundo" aria-hidden />
        <div>
          <Reveal><p className="etiqueta"><PulseDot /> Atualizado em {dataBR(publicos.coletado_em)}</p></Reveal>
          <Reveal delay={80}><h1>Os números de Penedo, <em>explicados de um jeito simples</em>.</h1></Reveal>
          <Reveal delay={160}><p className="lead">Escolha um assunto e veja a resposta em número e em desenho. Todos os dados vêm de órgãos oficiais e mostram de onde vieram.</p></Reveal>
          <Reveal delay={240} className="inicio-ctas">
            <a href="#assuntos" className="btn btn-pri brilho">Escolher um assunto <Icone n="baixo" t={18} /></a>
            <a href="#como-funciona" className="btn btn-sec">Como funciona</a>
          </Reveal>
        </div>
        <Reveal delay={120}>
          <div className="retrato">
            <div className="retrato-cab"><b>Penedo · Alagoas</b><span>Contorno oficial do IBGE</span></div>
            <Contorno geo={publicos.malha} w={520} h={330} />
            <div className="fatos">
              <div className="fato"><b>{pop ? <CountUp valor={pop.valor} formato="int" /> : "—"}</b><span>moradores ({pop?.periodo})</span></div>
              <div className="fato"><b>{km ? <CountUp valor={km.valor} formato="dec1" /> : "—"}</b><span>km² de área</span></div>
              <div className="fato"><b>{rec ? `R$ ${fmt(rec.valor / 1e6, "int")} mi` : "—"}</b><span>arrecadados em {rec?.periodo}</span></div>
            </div>
          </div>
        </Reveal>
      </section>

      <section id="assuntos" className="secao">
        <Reveal className="secao-cab">
          <h2>Sobre o que você quer saber?</h2>
          <p>Clique em um assunto. As respostas aparecem logo abaixo.</p>
        </Reveal>
        <div className="abas" role="tablist" aria-label="Assuntos" ref={abasRef} onKeyDown={teclas}>
          {TEMAS.map((t, k) => (
            <button key={t.id} id={`aba-${t.id}`} role="tab" type="button" className="aba" aria-selected={k === idx} aria-controls="painel-assunto" tabIndex={k === idx ? 0 : -1}
              onClick={() => escolher(k)}>
              <span className="aba-ico"><Icone n={t.icone} t={24} /></span>
              <b>{t.curto}</b>
              <small>{indicadoresDo(t.id).length} {indicadoresDo(t.id).length === 1 ? "pergunta" : "perguntas"}</small>
            </button>
          ))}
          <div className="aba-trilho" aria-hidden><i style={{ left: `${idx * 20}%` }} /></div>
        </div>

        <div id="painel-assunto" role="tabpanel" aria-labelledby={`aba-${atual.id}`} key={atual.id} className="entra">
          <div className="tema-cab">
            <span className="aba-ico"><Icone n={atual.icone} t={26} /></span>
            <div><h3>{atual.nome}</h3><p>{atual.intro}</p></div>
          </div>
          <div className="respostas">
            {indicadoresDo(atual.id).map(i => <CartaoResposta key={i.id} ind={i} />)}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="secao">
        <Reveal className="secao-cab">
          <h2>Como os números chegam aqui</h2>
          <p>Quatro passos, sempre os mesmos, para todos os números da página.</p>
        </Reveal>
        <ScrollStepper passos={PASSOS} />
      </section>

      <section className="secao">
        <Reveal className="secao-cab">
          <h2>O que significa cada etiqueta</h2>
          <p>Todo número tem uma etiqueta colorida dizendo de onde ele veio.</p>
        </Reveal>
        <div className="grade-selos">
          {selosUsados.map((s, k) => (
            <Reveal key={s} delay={k * 80}>
              <div className="selo-card"><span className={`selo selo-${s}`}>{SELOS[s].curto}</span><p>{SELOS[s].explica}</p></div>
            </Reveal>
          ))}
        </div>
        <Reveal className="cta-final" style={{ marginTop: 28 }}>
          <div>
            <h3>Trabalha na Prefeitura de Penedo?</h3>
            <p>O painel das secretarias reúne os números internos, o mapa por bairro e povoado e o lançamento de dados de cada área. O acesso é liberado pela administração.</p>
          </div>
          <Link to={profile?.ativo ? "/painel" : "/entrar"} className="btn btn-pri brilho">{profile?.ativo ? "Abrir o painel" : "Entrar no painel"} <Icone n="seta" t={16} /></Link>
        </Reveal>
      </section>
    </LayoutPublico>
  );
}
