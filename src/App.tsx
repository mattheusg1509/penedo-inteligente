import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import Layout from "./components/Layout";
import { Marca } from "./components/ui";
import Vitrine from "./pages/Vitrine"; import Metodologia from "./pages/Metodologia"; import Login from "./pages/Login";
// Telas internas (com Recharts) só carregam depois do login: a vitrine pública fica leve.
const Painel = lazy(() => import("./pages/Painel")); const Lancamento = lazy(() => import("./pages/Lancamento")); const Usuarios = lazy(() => import("./pages/Usuarios"));
const Mapa = lazy(() => import("./pages/Mapa"));
// Painel público por assunto, ficha do número e busca: carregam com o gráfico (Recharts) e os dados.
const Assunto = lazy(() => import("./pages/Assunto")); const Indicador = lazy(() => import("./pages/Indicador")); const Catalogo = lazy(() => import("./pages/Catalogo")); const Cruzamento = lazy(() => import("./pages/Cruzamento"));

export default function App() {
  const { profile } = useAuth();
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) scrollTo(0, 0); else document.getElementById(hash.slice(1))?.scrollIntoView(); }, [pathname, hash]);
  return (
    <Routes>
      {/* Público: vitrine e metodologia */}
      <Route path="/" element={<Vitrine />} />
      <Route path="/metodologia" element={<Metodologia />} />
      <Route path="/dados/:id" element={<Suspense fallback={<Carregando />}><Assunto /></Suspense>} />
      <Route path="/indicador/:id" element={<Suspense fallback={<Carregando />}><Indicador /></Suspense>} />
      <Route path="/indicadores" element={<Suspense fallback={<Carregando />}><Catalogo /></Suspense>} />
      <Route path="/entrar" element={profile?.ativo ? <Navigate to="/painel" replace /> : profile ? <Pendente /> : <Login />} />
      {/* Restrito: servidores ativos */}
      <Route path="/*" element={<Privado />} />
    </Routes>
  );
}

function Privado() {
  const { profile, loading } = useAuth();
  if (loading) return <div className="tela-centro"><Marca t={44} /><p className="sub">Carregando…</p></div>;
  if (!profile) return <Navigate to="/entrar" replace />;
  if (!profile.ativo) return <Pendente />;
  const r = profile.role;
  return (
    <Layout>
      <Suspense fallback={<p className="sub">Carregando…</p>}><Routes>
        <Route path="/painel" element={<Painel />} />
        <Route path="/mapa" element={<Mapa />} />
        <Route path="/cruzamento" element={<Cruzamento />} />
        {(r === "secretario" || r === "admin") && <Route path="/lancamento" element={<Lancamento />} />}
        {r === "admin" && <Route path="/usuarios" element={<Usuarios />} />}
        <Route path="*" element={<Navigate to="/painel" replace />} />
      </Routes></Suspense>
    </Layout>
  );
}

function Carregando() {
  return <div className="tela-centro"><Marca t={44} /><p className="sub">Carregando os números…</p></div>;
}

function Pendente() {
  const { signOut } = useAuth();
  return (
    <div className="tela-centro">
      <div className="form-card">
        <Marca t={44} />
        <h1>Acesso aguardando ativação</h1>
        <p className="sub">Seu cadastro foi criado. Um administrador precisa ativar o perfil e definir sua secretaria.</p>
        <button className="btn btn-sec" onClick={signOut}>Sair</button>
      </div>
    </div>
  );
}
