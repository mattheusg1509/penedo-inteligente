import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { publicos } from "../data/catalogo";
import Contorno from "../components/Contorno";
import { BotaoTema, Icone, Marca } from "../components/ui";

function traduzir(m: string) {
  if (/invalid login credentials/i.test(m)) return "E-mail ou senha incorretos. Se você já usa o EVA da Planejare, a senha é a mesma.";
  if (/email not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (/already registered/i.test(m)) return "Este e-mail já tem conta (é a mesma do EVA da Planejare). Clique em Entrar e use a mesma senha.";
  if (/failed to fetch/i.test(m)) return "Sem conexão com o servidor. Confira a internet e tente de novo.";
  if (/password/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
  return m;
}

export default function Login() {
  const [email, setEmail] = useState(""); const [senha, setSenha] = useState(""); const [nome, setNome] = useState("");
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; txt: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar(e: FormEvent) {
    e.preventDefault(); setMsg(null); setEnviando(true);
    const { error } = modo === "entrar"
      ? await supabase.auth.signInWithPassword({ email, password: senha })
      : await supabase.auth.signUp({ email, password: senha, options: { data: { nome, produto: "penedo" }, emailRedirectTo: location.origin + "/entrar" } });
    setEnviando(false);
    if (error) setMsg({ tipo: "erro", txt: traduzir(error.message) });
    else if (modo === "cadastrar") setMsg({ tipo: "ok", txt: "Cadastro criado. Confirme pelo link enviado ao seu e-mail e aguarde a ativação pelo administrador. Se você já tem conta no EVA da Planejare, é só entrar com o mesmo e-mail e senha." });
  }
  return (
    <div className="login">
      <aside className="login-arte">
        <Link to="/" className="logo"><Marca /><span>Penedo Inteligente</span></Link>
        <div className="login-mapa"><Contorno geo={publicos.malha} w={480} h={340} grade={false} azulejo /></div>
        <div>
          <h2>Os números da Prefeitura de Penedo num só lugar</h2>
          <p>Dados das secretarias e dos órgãos oficiais, cada um com a origem e quem lançou.</p>
        </div>
      </aside>
      <main className="login-form">
        <div className="canto-tema"><BotaoTema /></div>
        <form onSubmit={enviar} className="form-card">
          <Link to="/" className="voltar"><Icone n="seta" t={14} /> Voltar à página pública</Link>
          <h1>{modo === "entrar" ? "Entrar no painel" : "Criar acesso"}</h1>
          <p className="sub">Só para servidores da Prefeitura com acesso liberado.</p>
          {modo === "cadastrar" && <label>Nome<input value={nome} onChange={e => setNome(e.target.value)} required autoComplete="name" /></label>}
          <label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label>Senha<input type="password" minLength={8} value={senha} onChange={e => setSenha(e.target.value)} required autoComplete={modo === "entrar" ? "current-password" : "new-password"} /></label>
          <button className="btn btn-pri largo" disabled={enviando}>{enviando ? "Aguarde…" : modo === "entrar" ? "Entrar" : "Cadastrar"}</button>
          {msg && <p className={`msg msg-${msg.tipo}`} role="status">{msg.txt}</p>}
          <p className="troca">{modo === "entrar" ? "Ainda não tem acesso?" : "Já tem conta?"}{" "}
            <button type="button" className="link" onClick={() => { setModo(modo === "entrar" ? "cadastrar" : "entrar"); setMsg(null); }}>{modo === "entrar" ? "Criar conta" : "Entrar"}</button></p>
          {modo === "cadastrar" && <p className="nota">O cadastro nasce desativado. Um administrador libera o acesso e define seu perfil e sua secretaria.</p>}
        </form>
      </main>
    </div>
  );
}
