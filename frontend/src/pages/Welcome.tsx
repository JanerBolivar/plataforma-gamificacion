import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Gamepad2, UserCheck, Sparkles, BookOpen, User as UserIcon, Check } from 'lucide-react';
import { toast } from 'sonner';
import { ModelPreview } from '../components/game/ModelPreview';

export const Welcome: React.FC = () => {
  const { user, updateAvatarModel } = useAuth();
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  const currentAvatar = user?.avatarModel || 'female';

  const handleSelectAvatar = async (model: 'female' | 'man') => {
    if (model === currentAvatar || isUpdatingAvatar) return;
    setIsUpdatingAvatar(true);
    try {
      await updateAvatarModel(model);
      toast.success(
        model === 'female'
          ? 'Avatar femenino seleccionado y guardado.'
          : 'Avatar masculino seleccionado y guardado.'
      );
    } catch {
      toast.error('No se pudo guardar la selección del avatar.');
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Administrador';
      case 'TEACHER':
        return 'Docente';
      case 'STUDENT':
        return 'Estudiante';
      default:
        return role;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Bienvenido, {user?.firstName} {user?.lastName}
            </h1>
            <p className="text-sm text-muted-foreground">
              Plataforma de gamificación y experiencias de aprendizaje interactivo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="px-2.5 py-1 text-xs font-medium gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
              Rol: {getRoleLabel(user?.role)}
            </Badge>
            <Badge variant="success" className="px-2.5 py-1 text-xs font-medium">
              Activo
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Seccion de Seleccion de Avatar 3D */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3 border-b border-border pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
            <UserIcon className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold tracking-tight">
              Personalización de Avatar 3D
            </CardTitle>
            <CardDescription className="text-xs">
              Seleccione la apariencia humanoide para su personaje en las partidas multijugador
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Opcion Avatar Femenino */}
            <div
              onClick={() => handleSelectAvatar('female')}
              className={`relative cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between ${
                currentAvatar === 'female'
                  ? 'border-primary bg-accent/40 ring-1 ring-primary shadow-sm'
                  : 'border-border bg-background/50 hover:border-muted-foreground/40 hover:bg-accent/20'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">
                      Avatar Femenino
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      Por defecto
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Modelo estilizado femenino con chaqueta azul y falda oscura.
                  </p>
                </div>
                {currentAvatar === 'female' && (
                  <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>

              {/* Visor 3D Interactivo (sin modificar) */}
              <ModelPreview modelUrl="/models/pj/female_boddy.glb" className="h-56 my-2" />

              <div className="mt-2 pt-3 border-t border-border flex justify-between items-center text-xs">
                <span className="text-muted-foreground text-[11px] font-mono">female_boddy.glb</span>
                <Button
                  size="sm"
                  variant={currentAvatar === 'female' ? 'default' : 'outline'}
                  disabled={isUpdatingAvatar}
                  className="h-7 text-xs"
                >
                  {currentAvatar === 'female' ? 'Seleccionado' : 'Elegir'}
                </Button>
              </div>
            </div>

            {/* Opcion Avatar Masculino */}
            <div
              onClick={() => handleSelectAvatar('man')}
              className={`relative cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between ${
                currentAvatar === 'man'
                  ? 'border-primary bg-accent/40 ring-1 ring-primary shadow-sm'
                  : 'border-border bg-background/50 hover:border-muted-foreground/40 hover:bg-accent/20'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">
                      Avatar Masculino
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Modelo estilizado masculino con chaqueta verde oscuro y pantalón.
                  </p>
                </div>
                {currentAvatar === 'man' && (
                  <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>

              {/* Visor 3D Interactivo (sin modificar) */}
              <ModelPreview modelUrl="/models/pj/man_boddy.glb" className="h-56 my-2" />

              <div className="mt-2 pt-3 border-t border-border flex justify-between items-center text-xs">
                <span className="text-muted-foreground text-[11px] font-mono">man_boddy.glb</span>
                <Button
                  size="sm"
                  variant={currentAvatar === 'man' ? 'default' : 'outline'}
                  disabled={isUpdatingAvatar}
                  className="h-7 text-xs"
                >
                  {currentAvatar === 'man' ? 'Seleccionado' : 'Elegir'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center gap-3 pb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold tracking-tight">Módulo de Partidas y Retos</CardTitle>
              <CardDescription className="text-xs">Entornos interactivos y gamificados</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p className="text-xs leading-relaxed">
              Cree o únase a salas colaborativas por equipos para explorar la Isla del Pantano y competir en el desafío del Circo.
            </p>
            <p className="text-[11px] text-muted-foreground/80">
              Soporte sincronizado para salas multijugador en tiempo real.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center gap-3 pb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold tracking-tight">Mundo Virtual 3D</CardTitle>
              <CardDescription className="text-xs">Experiencias inmersivas con Three.js</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p className="text-xs leading-relaxed">
              Explore escenarios tridimensionales con su avatar personalizado e interactúe con tarjetas educativas en tiempo real.
            </p>
            <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> Estrategia del Océano Azul &bull; UNIAMAZONIA
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Welcome;
