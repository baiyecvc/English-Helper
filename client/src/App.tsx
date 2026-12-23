import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import Home from './pages/Home';
import Vocab from './pages/Vocab';
import Review from './pages/Review';
import History from './pages/History';
import About from './pages/About';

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
    { to: '/about', label: '关于' },
  ];
  return (
    <div className="min-h-screen">
      <nav className="bg-white/85 backdrop-blur shadow-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="font-bold text-lg mr-3 flex items-center gap-1.5">
              <span className="text-xl">📚</span>
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                语境背单词
              </span>
            </span>
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={
                  'px-3 py-1.5 rounded-lg text-sm transition ' +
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
            <span className="hidden sm:inline max-w-32 truncate">{email}</span>
            <button
              onClick={logout}
              className="px-2 py-1 rounded hover:bg-slate-100 transition"
            >
              退出
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-4 py-4 sm:py-6">{children}</main>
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
      <Route
        path="/about"
        element={
          <RequireAuth>
            <Layout>
              <About />
            </Layout>
          </RequireAuth>
        }
      />
    </Routes>
  );
}
