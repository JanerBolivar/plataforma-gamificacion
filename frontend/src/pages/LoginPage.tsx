import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Gamepad2, LogIn, ArrowLeft, AlertCircle } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginWithMicrosoft } = useAuth();
  const [searchParams] = useSearchParams();
  const errorParam = searchParams.get('error');

  const getErrorMessage = (error: string | null) => {
    switch (error) {
      case 'oauth_failed':
        return 'La autorización con Microsoft fue cancelada o rechazada.';
      case 'missing_code':
        return 'No se recibió el código de verificación de Microsoft.';
      case 'authentication_failed':
        return 'Error al procesar el inicio de sesión con el servidor.';
      default:
        return error ? 'Ocurrió un problema durante la autenticación.' : null;
    }
  };

  const errorMessage = getErrorMessage(errorParam);

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between max-w-6xl mx-auto">
        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <Link to="/">
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio
          </Link>
        </Button>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Gamepad2 className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Blue Ocean Frontier
          </h1>
          <p className="text-sm text-muted-foreground">
            Acceso institucional mediante Microsoft Entra ID
          </p>
        </div>

        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-lg font-semibold tracking-tight">Iniciar sesión</CardTitle>
            <CardDescription className="text-xs">
              Utilice su cuenta de correo institucional o de Microsoft para continuar.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {errorMessage && (
              <Alert variant="destructive" className="text-xs">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Button
              onClick={loginWithMicrosoft}
              className="w-full h-10 flex items-center justify-center gap-2 text-sm font-medium"
            >
              <LogIn className="w-4 h-4" />
              Continuar con Microsoft
            </Button>
          </CardContent>

          <CardFooter className="flex justify-center border-t border-border pt-4">
            <p className="text-xs text-muted-foreground text-center">
              Autenticación única OAuth 2.0 / OpenID Connect
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
