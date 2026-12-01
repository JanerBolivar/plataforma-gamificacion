import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2 } from 'lucide-react';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    refreshUser()
      .then(() => {
        navigate('/', { replace: true });
      })
      .catch(() => {
        setError('Error al validar la sesión del usuario.');
        setTimeout(() => navigate('/login?error=invalid_session', { replace: true }), 2500);
      });
  }, [refreshUser, navigate]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-sm rounded-xl border-border bg-card shadow-sm">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <CardTitle className="text-lg font-semibold tracking-tight">Procesando autenticación</CardTitle>
          <CardDescription className="text-xs">
            {error ? error : 'Validando credenciales y preparando sesión de usuario...'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-3/4 mx-auto" />
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthCallbackPage;
