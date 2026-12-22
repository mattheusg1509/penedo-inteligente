// Assistente do painel: botão flutuante + janela de conversa. Responde com IA (função do EVA) quando ela
// está ligada e, sempre que não estiver, com a busca nos números do próprio painel (src/lib/assistente.ts).
import { FormEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { abrirAssistente, fecharAssistente, limparConversa, Mensagem, perguntar, SUGESTOES, useAssistente } from "../lib/assistente";
import { contraAlagoas, indice, Painel, periodoTela, usePainel, valorRef, valorTela } from "../lib/painel";
import { Icone } from "./ui";

/** Campo "pergunte ao assistente" para pôr dentro das páginas (capa, painel interno). */
export function CampoPergunta({ rotulo = "Pergunte sobre Penedo", exemplo = "Ex.: como está a mortalidade infantil?" }: { rotulo?: string; exemplo?: string }) {
  const [q, setQ] = useState("");
  return (
    <form className="pergunta" role="search" onSubmit={e => { e.preventDefault(); abrirAssistente(q); setQ(""); }}>
      <label className="sr" htmlFor="pergunta-capa">{rotulo}</label>
      <Icone n="assist" t={22} />
      <input id="pergunta-capa" value={q} onChange={e => setQ(e.target.value)} placeholder={exemplo} maxLength={500} autoComplete="off" />
      <button className="btn btn-ocre" type="submit">Perguntar</button>
    </form>
  );
}

function Citado({ p, id }: { p: Painel; id: string }) {
  const i = indice(p)[id];
  if (!i) return null;
  const v = valorTela(i, valorRef(i)), c = contraAlagoas(i);
  return (
    <Link to={`/indicador/${encodeURIComponent(i.id)}`} className="as-num" onClick={() => { if (innerWidth < 760) fecharAssistente(); }}>
      <span className="as-num-nome">{i.curto || i.nome}</span>
      <span className="as-num-v"><b>{v.v}</b>{v.u && <small>{v.u}</small>}</span>
      <span className="as-num-pe">{periodoTela(i.ref)}{c && <span className={`tom-${c.tom}`}> · {c.seta} {c.texto}</span>}</span>
    </Link>
  );
}

function Balao({ m, p }: { m: Mensagem; p: Painel | null }) {
  if (m.de === "voce") return <div className="as-msg as-voce"><p>{m.texto}</p></div>;
  const linhas = m.texto.split("\n").map(l => l.trim()).filter(Boolean);
  const blocos: (string | string[])[] = [];
  for (const l of linhas) {
    if (/^[-•*]\s+/.test(l)) { const u = blocos[blocos.length - 1]; const t = l.replace(/^[-•*]\s+/, ""); if (Array.isArray(u)) u.push(t); else blocos.push([t]); }
    else blocos.push(l);
  }
  return (
    <div className="as-msg as-ia">
      {!m.texto && m.escrevendo && <p className="as-pensando"><i /><i /><i /><span className="sr">Procurando nos números…</span></p>}
      {blocos.map((b, k) => Array.isArray(b) ? <ul key={k}>{b.map((t, j) => <li key={j}>{t}</li>)}</ul> : <p key={k}>{b}</p>)}
      {p && m.ids.length > 0 && !m.escrevendo && <div className="as-nums">{m.ids.slice(0, 4).map(id => <Citado key={id} p={p} id={id} />)}</div>}
      {!m.escrevendo && m.modo && <span className="as-modo">{m.modo === "ia" ? "Resposta escrita por IA com os números do painel. Confira na ficha de cada número." : "Resposta montada pela busca nos números do painel."}</span>}
    </div>
  );
}

export default function Assistente() {
  const { aberto, msgs, ocupado, ia } = useAssistente();
  const { p } = usePainel();
  const [q, setQ] = useState("");
  const fim = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null), corpo = useRef<HTMLDivElement>(null);
  useEffect(() => { if (aberto) campo.current?.focus(); }, [aberto]);
  // enquanto escreve, acompanha o fim; quando termina, volta para o começo da resposta
  useEffect(() => {
    const ult = msgs[msgs.length - 1];
    if (ult && ult.de === "assistente" && !ult.escrevendo) [...(corpo.current?.querySelectorAll(".as-msg") ?? [])].pop()?.scrollIntoView({ block: "start" });
    else fim.current?.scrollIntoView({ block: "end" });
  }, [msgs, aberto]);
  useEffect(() => {
    if (!aberto) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") fecharAssistente(); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [aberto]);
  const enviar = (e: FormEvent) => { e.preventDefault(); if (!q.trim() || ocupado) return; perguntar(q); setQ(""); };

  if (!aberto) return (
    <button type="button" className="as-botao" onClick={() => abrirAssistente()} aria-haspopup="dialog">
      <Icone n="assist" t={22} /><span>Perguntar ao assistente</span>
    </button>
  );
  return (
    <aside className="as-painel" role="dialog" aria-label="Assistente de Penedo">
      <header className="as-topo">
        <span className="as-selo"><Icone n="assist" t={20} /></span>
        <div><b>Assistente de Penedo</b><small>{ia ? "Responde com IA, só com os números do painel" : "Responde com os números do painel"}</small></div>
        {msgs.length > 0 && <button type="button" className="as-ic" onClick={limparConversa} title="Apagar a conversa" aria-label="Apagar a conversa"><Icone n="limpar" t={18} /></button>}
        <button type="button" className="as-ic" onClick={fecharAssistente} title="Fechar" aria-label="Fechar o assistente"><Icone n="fechar" t={20} /></button>
      </header>
      <div className="as-corpo" aria-live="polite" ref={corpo}>
        {msgs.length === 0 ? (
          <div className="as-inicio">
            <p className="as-oi">Pergunte em português do dia a dia. Eu procuro nos {p ? p.indicadores.length : "400"} números oficiais de Penedo e respondo com o valor, o período e a comparação com Alagoas.</p>
            <p className="as-sub">Perguntas que você pode fazer</p>
            <div className="as-sugestoes">{SUGESTOES.map(s => <button key={s} type="button" onClick={() => perguntar(s)}>{s}</button>)}</div>
          </div>
        ) : msgs.map((m, k) => <Balao key={k} m={m} p={p} />)}
        <div ref={fim} />
      </div>
      <form className="as-envio" onSubmit={enviar}>
        <label className="sr" htmlFor="as-campo">Sua pergunta</label>
        <input id="as-campo" ref={campo} value={q} onChange={e => setQ(e.target.value)} placeholder="Escreva sua pergunta" maxLength={500} autoComplete="off" />
        <button type="submit" className="as-enviar" disabled={ocupado || !q.trim()} aria-label="Enviar pergunta"><Icone n="enviar" t={20} /></button>
      </form>
      <p className="as-aviso">O assistente usa só os dados públicos do painel. Não escreva dados pessoais.</p>
    </aside>
  );
}
