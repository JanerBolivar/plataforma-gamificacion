import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMatchAccessGuard, GameStage } from '../hooks/useMatchAccessGuard';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Compass, Loader2, MonitorOff, ArrowLeft, RefreshCw } from 'lucide-react';

interface MatchAccessGuardProps {
  requiredStage: GameStage;
  children: React.ReactNode;
}

interface ScreenValidationState {
  isEligible: boolean;
  screenWidth: number;
  screenHeight: number;
  estimatedInches: number;
}

const MIN_REQUIRED_INCHES = 13;
const CSS_PIXELS_PER_INCH = 96;
const MIN_LOGICAL_LONG_SIDE = 1280;
const MIN_LOGICAL_SHORT_SIDE = 720;

function evaluateScreenSize(): ScreenValidationState {
  if (typeof window === 'undefined' || !window.screen) {
    return {
      isEligible: true,
      screenWidth: 1920,
      screenHeight: 1080,
      estimatedInches: 22.9,
    };
  }

  const screenWidth = window.screen.width;
  const screenHeight = window.screen.height;
  const diagonalPx = Math.hypot(screenWidth, screenHeight);
  const estimatedInches = diagonalPx / CSS_PIXELS_PER_INCH;

  const longSide = Math.max(screenWidth, screenHeight);
  const shortSide = Math.min(screenWidth, screenHeight);

  const isEligible =
    estimatedInches >= MIN_REQUIRED_INCHES &&
    longSide >= MIN_LOGICAL_LONG_SIDE &&
    shortSide >= MIN_LOGICAL_SHORT_SIDE;

  return {
    isEligible,
    screenWidth,
    screenHeight,
    estimatedInches,
  };
}

/**
 * Componente envoltorio de proteccion que valida permisos, estado, etapa de la partida
 * y tamano minimo de pantalla (>= 13 pulgadas) antes de renderizar la escena 3D.
 */
export const MatchAccessGuard: React.FC<MatchAccessGuardProps> = ({
  requiredStage,
  children,
}) => {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { isChecking, isAuthorized } = useMatchAccessGuard(matchId, requiredStage);
  const [screenState, setScreenState] = useState<ScreenValidationState>(() => evaluateScreenSize());

  const refreshScreenCheck = useCallback(() => {
    setScreenState(evaluateScreenSize());
  }, []);

  useEffect(() => {
    refreshScreenCheck();
    window.addEventListener('resize', refreshScreenCheck);
    window.addEventListener('orientationchange', refreshScreenCheck);
    return () => {
      window.removeEventListener('resize', refreshScreenCheck);
      window.removeEventListener('orientationchange', refreshScreenCheck);
    };
  }, [refreshScreenCheck]);

  const canEnterThreeEnv = screenState.isEligible && !isChecking && isAuthorized;

  useEffect(() => {
    document.documentElement.classList.toggle('three-env', canEnterThreeEnv);
    return () => {
      document.documentElement.classList.remove('three-env');
    };
  }, [canEnterThreeEnv]);

  if (!screenState.isEligible) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-background text-foreground p-4">
        <Card className="w-full max-w-md rounded-xl border-border bg-card text-card-foreground shadow-sm">
          <CardHeader className="text-center space-y-3 pb-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-destructive">
              <MonitorOff className="h-6 w-6" />
            </div>
            <div className="flex justify-center">
              <Badge variant="destructive" className="text-[11px]">
                Pantalla no compatible
              </Badge>
            </div>
            <CardTitle className="text-xl font-semibold tracking-tight">
              Se requiere pantalla de mínimo 13 pulgadas
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              Los entornos virtuales 3D de Blue Ocean Frontier requieren una pantalla de al menos 13&quot; para visualizar correctamente los controles, tableros y paneles interactivos.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Resolución de pantalla detectada:</span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {screenState.screenWidth} &times; {screenState.screenHeight} px
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Tamaño estimado:</span>
                <span className="font-mono font-medium tabular-nums text-destructive">
                  {screenState.estimatedInches.toFixed(1)}&quot;
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">Mínimo requerido:</span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  13.0&quot; (&ge; 1280 &times; 720 px)
                </span>
              </div>
            </div>

            <p className="text-[11px] text-center text-muted-foreground leading-relaxed">
              Por favor ingrese desde un computador portátil, equipo de escritorio o monitor externo compatible.
            </p>
          </CardContent>

          <CardFooter className="flex flex-col sm:flex-row gap-2 border-t border-border pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={refreshScreenCheck}
              className="w-full sm:flex-1 gap-1.5 text-xs h-9"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </Button>
            <Button
              size="sm"
              onClick={() => navigate('/matches', { replace: true })}
              className="w-full sm:flex-1 gap-1.5 text-xs h-9"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Lobby
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (isChecking) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md rounded-xl border-border bg-card text-card-foreground shadow-sm">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
              <Compass className="h-5 w-5 animate-pulse" />
            </div>
            <CardTitle className="text-lg font-semibold tracking-tight">
              Verificando acceso a la partida
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-xs text-muted-foreground">
              Validando etapa ({requiredStage === 'SWAMP' ? 'Pantano' : 'Circo'}), estado y asignación de equipo...
            </p>
            <div className="flex justify-center py-2">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
            <div className="space-y-2 pt-2">
              <Skeleton className="h-3.5 w-3/4 mx-auto" />
              <Skeleton className="h-3 w-1/2 mx-auto" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
};

export default MatchAccessGuard;
