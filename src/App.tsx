import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import Layout from "./components/Layout";
import Login from "./pages/Login"; import Painel from "./pages/Painel"; import Lancamento from "./pages/Lancamento"; import Usuarios from "./pages/Usuarios"; import Mapa from "./pages/Mapa"; import Cruzamento from "./pages/Cruzamento";
export default function App() {
  const { profile, loading } = useAuth();
  if (loading) return <p className="center">Carregando…</p>;
  if (!profile) return <Login />;
  if (!profile.ativo) return <Pendente />;
  const r = profile.role;
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Painel />} />
        <Route path="/mapa" element={<Mapa />} />
        <Route path="/cruzamento" element={<Cruzamento />} />
        {(r === "secretario" || r === "admin") && <Route path="/lancamento" element={<Lancamento />} />}
        {r === "admin" && <Route path="/usuarios" element={<Usuarios />} />}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
}
function Pendente() {
  const { signOut } = useAuth();
  return <div className="center card"><h2>Acesso aguardando ativação</h2><p>Seu cadastro foi criado. Um administrador precisa ativar seu perfil.</p><button onClick={signOut}>Sair</button></div>;
}
