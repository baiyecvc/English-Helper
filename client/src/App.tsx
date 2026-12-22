import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import Home from './pages/Home';
import Vocab from './pages/Vocab';
import Review from './pages/Review';
import History from './pages/History';

function RequireAuth({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

function Layout({ children }: { children: ReactNode }) {
  const { email, logout } = useAuth();
  const location = useLocation();
  const links = [
    { to: '/', label: '学习' },
    { to: '/vocab', label: '生词本' },
    { to: '/history', label: '历史' },
  ];
  return (
    <div className="min-h-screen">
      <nav className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="font-bold text-lg mr-3">语境背单词</span>
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={
                  'px-3 py-1.5 rounded-md text-sm ' +
                  (location.pathname === l.to
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-slate-600 hover:bg-slate-100')
                }
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>{email}</span>
            <button
              onClick={logout}
              className="px-2 py-1 rounded hover:bg-slate-100"
            >
              退出
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Layout>
              <Home />
            </Layout>
          </RequireAuth>
        }
      />
      <Route
        path="/vocab"
        element={
          <RequireAuth>
            <Layout>
              <Vocab />
            </Layout>
          </RequireAuth>
        }
      />
      <Route
        path="/review"
        element={
          <RequireAuth>
            <Layout>
              <Review />
            </Layout>
          </RequireAuth>
        }
      />
      <Route
        path="/history"
        element={
          <RequireAuth>
            <Layout>
              <History />
            </Layout>
          </RequireAuth>
        }
      />
    </Routes>
  );
}
