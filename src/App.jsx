import { Navigate, Route, Routes } from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import ChatPage from './pages/ChatPage';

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
    <>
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
      <SpeedInsights />
    </>
  );
}
