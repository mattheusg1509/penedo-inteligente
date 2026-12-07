import { FormEvent, useState } from "react"; import { supabase } from "../lib/supabase";
export default function Login() {
  const [email, setEmail] = useState(""); const [senha, setSenha] = useState(""); const [nome, setNome] = useState("");
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar"); const [msg, setMsg] = useState("");
  async function enviar(e: FormEvent) {
    e.preventDefault(); setMsg("");
    const { error } = modo === "entrar"
      ? await supabase.auth.signInWithPassword({ email, password: senha })
      : await supabase.auth.signUp({ email, password: senha, options: { data: { nome } } });
    if (error) setMsg(error.message); else if (modo === "cadastrar") setMsg("Cadastro criado. Aguarde a ativação pelo administrador.");
  }
  return (
    <form className="center card" onSubmit={enviar}>
      <h2>PENEDO INTELIGENTE</h2><p className="mt">Acesso restrito a servidores autorizados</p>
      {modo === "cadastrar" && <input placeholder="Nome" value={nome} onChange={e => setNome(e.target.value)} required />}
      <input type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} required />
      <input type="password" placeholder="Senha" minLength={8} value={senha} onChange={e => setSenha(e.target.value)} required />
      <button className="primary">{modo === "entrar" ? "Entrar" : "Cadastrar"}</button>
      <button type="button" onClick={() => setModo(modo === "entrar" ? "cadastrar" : "entrar")}>{modo === "entrar" ? "Criar conta" : "Já tenho conta"}</button>
      {msg && <p className="mt">{msg}</p>}
    </form>
  );
}
