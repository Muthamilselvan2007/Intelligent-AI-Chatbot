import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));

function PageLoader() {
  return (
    <main className="full-page-loader" aria-label="Loading page">
      <span className="loader-orb" />
    </main>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="full-page-loader" aria-label="Checking your session">
        <span className="loader-orb" />
      </main>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <main className="full-page-loader" aria-label="Checking your session">
        <span className="loader-orb" />
      </main>
    );
  }
  return user ? <Navigate to="/" replace /> : <AuthPage />;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={<PublicRoute />} />
        <Route path="/register" element={<PublicRoute />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
