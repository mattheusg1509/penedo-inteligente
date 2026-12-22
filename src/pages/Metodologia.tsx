import { FONTES, FONTES_TESTADAS_EM, SELOS, SeloId, publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import LayoutPublico from "../components/LayoutPublico";
import { CabecalhoPagina, Icone, Reveal } from "../components/ui";
import { useAuth } from "../auth";
import { usePainel } from "../lib/painel";
import Layout from "../components/Layout";

const SIT = { ok: ["ok", "Funcionando"], fora: ["fora", "Fora do ar"], interno: ["interno", "Dado interno"] } as const;

function FontesPainel() {
  const { p } = usePainel();
  if (!p) return <p className="nota">Carregando as fontes do painel…</p>;
  const n: Record<string, number> = {};
  for (const i of p.indicadores) for (const f of new Set(i.fontes)) n[f] = (n[f] || 0) + 1;
  const lista = Object.entries(p.fontes).filter(([k]) => n[k]).sort((a, b) => n[b[0]] - n[a[0]]);
  return (
    <div className="tabela-wrap">
      <table className="tabela">
        <thead><tr><th>Fonte</th><th>Órgão</th><th>Números no painel</th><th>Buscado em</th></tr></thead>
        <tbody>{lista.map(([k, f]) => (
          <tr key={k}><td>{f.link ? <a href={f.link} target="_blank" rel="noreferrer">{f.nome}</a> : f.nome}{f.defasagem && <small>Atraso típico: {f.defasagem}</small>}</td>
            <td>{f.orgao}</td><td className="num">{n[k]}</td><td>{f.coletado_em ? dataBR(f.coletado_em) : "—"}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Conteudo() {
  return (
    <div className="metodo">
      <CabecalhoPagina titulo="De onde vêm os dados" sub={<>Cada número desta página tem dono: um órgão oficial que o publicou. Aqui estão todos eles, com o link para conferir. Fontes testadas em {FONTES_TESTADAS_EM}; últimos números buscados em {dataBR(publicos.coletado_em)}.</>} />

      <Reveal as="section" className="bloco">
        <h2>As regras que seguimos</h2>
        <ol className="principios">
          <li><b>Nenhum número sem origem.</b> Todo número mostra quem publicou, a que ano se refere e o dia em que foi buscado.</li>
          <li><b>Etiqueta de origem em todos.</b> A cor da etiqueta diz se o número veio direto do órgão oficial, de uma conta simples feita aqui, de outra instituição ou da própria secretaria.</li>
          <li><b>Não inventamos número.</b> Se o órgão ainda não publicou, aparece “—”. Nada é estimado para tapar buraco.</li>
          <li><b>Cada órgão publica no seu tempo.</b> Por isso um número é de 2026 e outro de 2023. A comparação com Alagoas só é feita usando o mesmo ano para os dois.</li>
          <li><b>Só dados gerais da cidade.</b> Nenhum nome, CPF ou endereço de pessoas (LGPD).</li>
          <li><b>“Melhor” ou “pior” sai de uma regra fixa.</b> Compara o número de Penedo com o de Alagoas, no mesmo ano, sabendo se ali mais é melhor (escola) ou pior (mortalidade).</li>
        </ol>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>As etiquetas de origem</h2>
        <div className="grade-selos compacta">
          {(Object.keys(SELOS) as SeloId[]).map(s => <div key={s} className="selo-card"><span className={`selo selo-${s}`}>{SELOS[s].curto}</span><p>{SELOS[s].explica}</p></div>)}
        </div>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>Todas as fontes</h2>
        <div className="tabela-wrap">
          <table className="tabela">
            <thead><tr><th>Fonte</th><th>O que traz</th><th>Sai a cada</th><th>Atraso normal</th><th>Situação</th></tr></thead>
            <tbody>{FONTES.map(f => (
              <tr key={f.id}>
                <td><b>{f.nome}</b><small>{f.orgao}{f.link && <> · <a href={f.link} target="_blank" rel="noreferrer">abrir <Icone n="fora" t={12} /></a></>}</small></td>
                <td>{f.entrega}</td><td>{f.periodicidade}</td><td>{f.defasagem}</td>
                <td><span className={`sit sit-${SIT[f.situacao][0]}`}>{SIT[f.situacao][1]}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="nota">MDS: em {FONTES_TESTADAS_EM} o serviço MI Social não respondia ao coletor próprio deste projeto. Os números do Cadastro Único e do Bolsa Família do painel vêm do observatório Planejare Dados, que os coletou (veja a tabela de fontes do painel acima).</p>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>Fontes do painel de dados</h2>
        <p>O painel por assunto (saúde, educação, assistência, trabalho, saneamento e população) usa a base do observatório <a href="https://planejareconsultoria.com.br/dados/municipio/?m=penedo" target="_blank" rel="noreferrer">Planejare Dados</a>, que coleta estas fontes oficiais para os 102 municípios de Alagoas, e o Censo Escolar e o IDEB direto do IBGE Cidades. Alertas e pontos fortes saem de regras escritas: 20% ou mais pior que Alagoas é alerta; de 10% a 20%, atenção; 10% ou mais melhor, ponto forte; ano incompleto não entra na comparação.</p>
        <FontesPainel />
        <p className="nota">Para atualizar: <code>node scripts/montar-painel.mjs</code> e publicar de novo.</p>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>Última busca automática</h2>
        <ul className="coletas">
          {publicos.coletas.map(c => <li key={c.etapa} className={c.status}><span className={`sit sit-${c.status === "ok" ? "ok" : "fora"}`}>{c.status === "ok" ? "ok" : "falha"}</span>{c.etapa}{c.erro && <small> · {c.erro}</small>}</li>)}
        </ul>
        <p className="nota">Para atualizar: <code>npm run coletar</code> e publicar de novo. Se uma fonte falhar, o número anterior dela é mantido com o aviso no cartão.</p>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>O que vem da própria Prefeitura</h2>
        <p>Alguns dados só existem nos sistemas da Prefeitura e entram pelo painel interno, lançados pela secretaria responsável: atendimentos na atenção básica, cobertura vacinal e registros da assistência social. Ficam com o selo “Secretaria” e a autoria registrada na trilha de auditoria.</p>
      </Reveal>
    </div>
  );
}

export default function Metodologia() {
  const { profile } = useAuth();
  return profile?.ativo ? <Layout><Conteudo /></Layout> : <LayoutPublico><div className="pub-pagina"><Conteudo /></div></LayoutPublico>;
}
