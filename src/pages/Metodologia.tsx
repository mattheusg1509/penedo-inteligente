import { FONTES, FONTES_TESTADAS_EM, SELOS, SeloId, publicos } from "../data/catalogo";
import { dataBR } from "../lib/formato";
import LayoutPublico from "../components/LayoutPublico";
import { CabecalhoPagina, Icone, Reveal } from "../components/ui";
import { useAuth } from "../auth";
import Layout from "../components/Layout";

const SIT = { ok: ["ok", "Respondendo"], fora: ["fora", "Fora do ar"], interno: ["interno", "Dado interno"] } as const;

function Conteudo() {
  return (
    <div className="metodo">
      <CabecalhoPagina titulo="Fontes e método" sub={<>De onde vem cada número e como ele chega à tela. Endpoints testados em {FONTES_TESTADAS_EM}; última coleta em {dataBR(publicos.coletado_em)}.</>} />

      <Reveal as="section" className="bloco">
        <h2>Princípios</h2>
        <ol className="principios">
          <li><b>Todo número carrega fonte, período de referência e data da coleta.</b> Sem os três, não vai para a tela.</li>
          <li><b>Selos que não se misturam.</b> Dado oficial, cálculo sobre dado oficial, índice próprio, dado de outra instituição e registro da secretaria aparecem sempre identificados.</li>
          <li><b>Lacuna não é preenchida com estimativa.</b> Se a fonte não publicou, aparece “—” e o dado mais recente com o aviso.</li>
          <li><b>Cada fonte tem sua defasagem.</b> O painel convive com anos e meses diferentes por indicador; a comparação com Alagoas só aparece quando os dois são do mesmo período.</li>
          <li><b>Só dados agregados.</b> Nenhum nome, CPF ou endereço de pessoas, em linha com a LGPD.</li>
          <li><b>Texto sai de regra, não de opinião.</b> Leituras como “melhor que Alagoas” vêm de comparação direta entre os dois números e do sentido do indicador.</li>
        </ol>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>Selos</h2>
        <div className="grade-selos compacta">
          {(Object.keys(SELOS) as SeloId[]).map(s => <div key={s} className="selo-card"><span className={`selo selo-${s}`}>{SELOS[s].curto}</span><p>{SELOS[s].explica}</p></div>)}
        </div>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>Catálogo de fontes</h2>
        <div className="tabela-wrap">
          <table className="tabela">
            <thead><tr><th>Fonte</th><th>O que entrega</th><th>Periodicidade</th><th>Defasagem</th><th>Situação</th></tr></thead>
            <tbody>{FONTES.map(f => (
              <tr key={f.id}>
                <td><b>{f.nome}</b><small>{f.orgao}{f.link && <> · <a href={f.link} target="_blank" rel="noreferrer">abrir <Icone n="fora" t={12} /></a></>}</small></td>
                <td>{f.entrega}</td><td>{f.periodicidade}</td><td>{f.defasagem}</td>
                <td><span className={`sit sit-${SIT[f.situacao][0]}`}>{SIT[f.situacao][1]}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="nota">MDS: em {FONTES_TESTADAS_EM} o serviço MI Social redirecionava para a página de avisos do ministério. O coletor do projeto continua pronto e volta a funcionar quando o serviço retornar.</p>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>Última coleta dos dados públicos</h2>
        <ul className="coletas">
          {publicos.coletas.map(c => <li key={c.etapa} className={c.status}><span className={`sit sit-${c.status === "ok" ? "ok" : "fora"}`}>{c.status === "ok" ? "ok" : "falha"}</span>{c.etapa}{c.erro && <small> · {c.erro}</small>}</li>)}
        </ul>
        <p className="nota">Para atualizar: <code>npm run coletar</code> e publicar de novo. Se uma fonte falhar, o número anterior dela é mantido com o aviso no cartão.</p>
      </Reveal>

      <Reveal as="section" className="bloco">
        <h2>O que depende de conexão</h2>
        <p>Alguns dados só existem nos sistemas da Prefeitura e entram pelo painel interno, lançados pela secretaria responsável: atendimentos na atenção básica, cobertura vacinal e registros da assistência social. Ficam com o selo “Secretaria” e a autoria registrada na trilha de auditoria.</p>
      </Reveal>
    </div>
  );
}

export default function Metodologia() {
  const { profile } = useAuth();
  return profile?.ativo ? <Layout><Conteudo /></Layout> : <LayoutPublico><div className="pub-pagina"><Conteudo /></div></LayoutPublico>;
}
