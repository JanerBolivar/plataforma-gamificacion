import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, ShieldAlert, LogOut } from 'lucide-react';

interface AccountStatusViewProps {
  status: 'PENDING' | 'BLOCKED';
}

export const AccountStatusView: React.FC<AccountStatusViewProps> = ({ status }) => {
  const { user, logout } = useAuth();

  const isPending = status === 'PENDING';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-sm">
        <CardHeader className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
              {isPending ? (
                <Clock className="w-6 h-6 text-amber-500" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-destructive" />
              )}
            </div>
          </div>
          <div className="flex justify-center">
            <Badge variant={isPending ? 'warning' : 'destructive'}>
              {isPending ? 'Pendiente de aprobación' : 'Acceso restringido'}
            </Badge>
          </div>
          <CardTitle className="text-xl font-semibold tracking-tight">
            {isPending ? 'Cuenta pendiente de activación' : 'Cuenta suspendida'}
          </CardTitle>
          <CardDescription className="text-xs">
            {isPending
              ? `Hola ${user?.firstName || ''}, su cuenta ha sido registrada en la plataforma.`
              : `La cuenta asociada a ${user?.email || ''} se encuentra restringida.`}
          </CardDescription>
        </CardHeader>

        <CardContent className="text-sm text-muted-foreground text-center space-y-3">
          {isPending ? (
            <p className="leading-relaxed">
              Por motivos de seguridad y control de acceso, un administrador de la institución
              debe autorizar y activar su perfil antes de poder acceder a las partidas y actividades.
            </p>
          ) : (
            <p className="leading-relaxed">
              El acceso a la plataforma ha sido suspendido temporal o definitivamente por un administrador.
              Por favor contacte al área administrativa para mayor información.
            </p>
          )}
        </CardContent>

        <CardFooter className="flex justify-center border-t border-border pt-4">
          <Button variant="outline" size="sm" onClick={logout} className="gap-2">
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default AccountStatusView;
