import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import AccountStatusView from './pages/AccountStatusView';
import AppLayout from './layouts/AppLayout';
import Home from './pages/Home';
import Welcome from './pages/Welcome';
import UsersPage from './pages/admin/UsersPage';
import MatchesPage from './pages/lobby/MatchesPage';
import MatchLobbyPage from './pages/lobby/MatchLobbyPage';
import GamePage from './pages/game/GamePage';
import CircoPage from './pages/game/CircoPage';
import { MatchAccessGuard } from './components/MatchAccessGuard';
import { Skeleton } from '@/components/ui/skeleton';
import { Toaster } from '@/components/ui/sonner';

/**
 * Envoltorio para rutas que exigen sesion activa y perfil activo.
 */
const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean; fullScreen?: boolean }> = ({
  children,
  adminOnly = false,
  fullScreen = false,
}) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-sm space-y-3">
          <Skeleton className="h-6 w-3/4 mx-auto" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6 mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.status === 'PENDING') {
    return <AccountStatusView status="PENDING" />;
  }

  if (user.status === 'BLOCKED') {
    return <AccountStatusView status="BLOCKED" />;
  }

  if (adminOnly && user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  if (fullScreen) {
    return <>{children}</>;
  }

  return <AppLayout>{children}</AppLayout>;
};

export const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !isLoading && user && user.status === 'ACTIVE' ? (
            <Navigate to="/" replace />
          ) : (
            <LoginPage />
          )
        }
      />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      {/* Ruta publica principal */}
      <Route path="/" element={<Home />} />

      {/* Ruta protegida: bienvenida y avatar */}
      <Route
        path="/welcome"
        element={
          <ProtectedRoute>
            <Welcome />
          </ProtectedRoute>
        }
      />

      <Route
        path="/matches"
        element={
          <ProtectedRoute>
            <MatchesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/matches/:id"
        element={
          <ProtectedRoute>
            <MatchLobbyPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/game/:matchId/pantano"
        element={
          <ProtectedRoute fullScreen>
            <MatchAccessGuard requiredStage="SWAMP">
              <GamePage />
            </MatchAccessGuard>
          </ProtectedRoute>
        }
      />

      <Route
        path="/game/:matchId/circo"
        element={
          <ProtectedRoute fullScreen>
            <MatchAccessGuard requiredStage="CIRCO">
              <CircoPage />
            </MatchAccessGuard>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute adminOnly>
            <UsersPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="bof-theme">
      <BrowserRouter>
        <AuthProvider>
          <AppContent />
          <Toaster position="top-right" />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
