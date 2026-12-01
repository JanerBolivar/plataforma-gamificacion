import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { matchService } from '../../services/match.service';
import { MatchLobbyDetails, LobbyParticipant } from '../../types/match';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Shield,
  Users,
  LogOut,
  Play,
  Plus,
  Mail,
  UserPlus,
  Check,
  X,
  Clock,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';

export const MatchLobbyPage: React.FC = () => {
  const { id: matchId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [lobby, setLobby] = useState<MatchLobbyDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal para crear equipo
  const [isTeamModalOpen, setIsTeamModalOpen] = useState<boolean>(false);
  const [teamName, setTeamName] = useState<string>('');
  const [teamActionLoading, setTeamActionLoading] = useState<boolean>(false);
  const [teamError, setTeamError] = useState<string | null>(null);

  // Referencia para evitar dobles alertas
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const fetchLobbyData = useCallback(async (isInitial = false) => {
    if (!matchId) return;
    try {
      const data = await matchService.getMatchLobby(matchId);

      // Si la partida paso a IN_PROGRESS
      if (data.match.status === 'IN_PROGRESS') {
        const myTeam = data.teams.find((t) =>
          t.members.some((m) => m.userId === user?.id)
        );

        if (myTeam) {
          toast.success('La partida ha comenzado.');
          if (data.match.currentStage === 'CIRCO') {
            navigate(`/game/${matchId}/circo`);
          } else {
            navigate(`/game/${matchId}/pantano`);
          }
          return;
        } else {
          toast.error('La partida ha iniciado y usted fue retirado por no pertenecer a ningún equipo.');
          navigate('/matches');
          return;
        }
      }

      if (data.match.status === 'CANCELLED' || data.match.status === 'FINISHED') {
        toast.info('La partida ya no se encuentra activa.');
        navigate('/matches');
        return;
      }

      setLobby(data);
      if (isInitial) setLoading(false);
    } catch {
      if (isInitial) {
        setError('No fue posible cargar el lobby de la partida.');
        setLoading(false);
      }
    }
  }, [matchId, user?.id, navigate]);

  useEffect(() => {
    fetchLobbyData(true);

    pollingRef.current = setInterval(() => {
      fetchLobbyData(false);
    }, 3000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [fetchLobbyData]);

  const myCurrentTeam = lobby?.teams.find((t) =>
    t.members.some((m) => m.userId === user?.id)
  );

  const isUserUnassigned = lobby?.unassignedParticipants.some((p) => p.userId === user?.id);

  const isCreatorOrStaff =
    lobby?.match.creator.id === user?.id ||
    user?.role === 'ADMIN' ||
    user?.role === 'TEACHER';

  const handleCreateTeam = async () => {
    if (!teamName.trim() || !matchId) return;
    setTeamActionLoading(true);
    setTeamError(null);
    try {
      await matchService.createTeam(matchId, teamName.trim());
      setIsTeamModalOpen(false);
      setTeamName('');
      fetchLobbyData(false);
    } catch (err: unknown) {
      if (err instanceof Error) setTeamError(err.message);
      else setTeamError('Error al crear el equipo.');
    } finally {
      setTeamActionLoading(false);
    }
  };

  const handleJoinTeam = async (teamId: string) => {
    if (!matchId) return;
    try {
      await matchService.joinTeam(matchId, teamId);
      toast.success('Se ha unido al equipo.');
      fetchLobbyData(false);
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(err.message);
      else toast.error('Error al unirse al equipo.');
    }
  };

  const handleLeaveTeam = async (teamId: string) => {
    if (!matchId) return;
    try {
      await matchService.leaveTeam(matchId, teamId);
      toast.info('Ha salido del equipo.');
      fetchLobbyData(false);
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(err.message);
      else toast.error('Error al salir del equipo.');
    }
  };

  const handleInviteUser = async (teamId: string, inviteeId: string) => {
    if (!matchId) return;
    try {
      await matchService.inviteToTeam(matchId, teamId, inviteeId);
      toast.success('Invitación enviada correctamente.');
      fetchLobbyData(false);
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(err.message);
      else toast.error('Error al enviar la invitación.');
    }
  };

  const handleRespondInvitation = async (invitationId: string, action: 'ACCEPT' | 'REJECT') => {
    if (!matchId) return;
    try {
      await matchService.respondInvitation(matchId, invitationId, action);
      if (action === 'ACCEPT') {
        toast.success('Invitación aceptada. Ha ingresado al equipo.');
      } else {
        toast.info('Invitación rechazada.');
      }
      fetchLobbyData(false);
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(err.message);
      else toast.error('Error al responder la invitación.');
    }
  };

  const handleLeaveMatch = async () => {
    if (!matchId) return;
    try {
      await matchService.leaveMatch(matchId);
      toast.success('Ha abandonado la partida.');
      navigate('/matches');
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(err.message);
      else toast.error('Error al salir de la partida.');
    }
  };

  const handleStartMatch = async () => {
    if (!matchId || !lobby) return;
    const teamsWithMembers = lobby.teams.filter((t) => t.members.length > 0);
    if (teamsWithMembers.length < 2) {
      toast.warning('Se requieren al menos 2 equipos con integrantes para iniciar la partida.');
      return;
    }
    try {
      await matchService.startMatch(matchId);
      toast.success('Partida iniciada satisfactoriamente.');
      navigate(`/game/${matchId}/pantano`);
    } catch (err: unknown) {
      if (err instanceof Error) toast.error(err.message);
      else toast.error('Error al iniciar la partida.');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-24 text-xs text-muted-foreground">
        Cargando sala de espera...
      </div>
    );
  }

  if (error || !lobby) {
    return (
      <div className="space-y-4 max-w-lg mx-auto py-12 text-center">
        <p className="text-sm text-destructive">{error || 'Partida no encontrada.'}</p>
        <Button variant="outline" size="sm" onClick={() => navigate('/matches')} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Volver a partidas
        </Button>
      </div>
    );
  }

  const teamsCount = lobby.teams.length;
  const teamsWithMembersCount = lobby.teams.filter((t) => t.members.length > 0).length;
  const canStartMatch = teamsWithMembersCount >= 2;
  const canCreateMoreTeams = teamsCount < lobby.match.maxTeams;

  return (
    <div className="space-y-6">
      {/* Encabezado principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/matches')}
              className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Lobby
            </Button>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {lobby.match.name}
            </h1>
            <Badge variant="warning" className="text-xs gap-1">
              <Clock className="w-3 h-3" />
              En espera
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Creada por {lobby.match.creator.firstName} {lobby.match.creator.lastName} ({lobby.match.creator.email})
          </p>
        </div>

        {/* Acciones principales */}
        <div className="flex items-center gap-2 flex-wrap">
          {isUserUnassigned && canCreateMoreTeams && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setTeamError(null);
                setIsTeamModalOpen(true);
              }}
              className="gap-1.5 text-xs h-8"
            >
              <Plus className="w-3.5 h-3.5" />
              Crear equipo
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleLeaveMatch}
            className="gap-1.5 text-xs h-8 text-destructive hover:text-destructive"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir de la partida
          </Button>

          {isCreatorOrStaff && (
            <Button
              size="sm"
              onClick={handleStartMatch}
              disabled={!canStartMatch}
              className="gap-1.5 text-xs h-8"
              title={
                !canStartMatch
                  ? 'Se requieren al menos 2 equipos con integrantes para iniciar la partida'
                  : 'Iniciar partida'
              }
            >
              <Play className="w-3.5 h-3.5" />
              Iniciar partida
            </Button>
          )}
        </div>
      </div>

      {/* Alerta de requisito minimo de equipos */}
      {isCreatorOrStaff && !canStartMatch && (
        <Alert className="rounded-xl border-border bg-card">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <AlertTitle className="text-sm font-semibold">
            Requisito para iniciar la partida
          </AlertTitle>
          <AlertDescription className="text-xs text-muted-foreground mt-1">
            Se requiere un mínimo de 2 equipos con al menos un integrante cada uno para iniciar la partida (Equipos listos: <span className="font-semibold text-foreground tabular-nums">{teamsWithMembersCount}/2</span>).
          </AlertDescription>
        </Alert>
      )}

      {/* Notificaciones de invitaciones pendientes */}
      {lobby.myPendingInvitations.length > 0 && (
        <Alert className="rounded-xl border-border bg-card">
          <Mail className="h-4 w-4 text-foreground" />
          <AlertTitle className="text-sm font-semibold">
            Invitaciones de equipo recibidas
          </AlertTitle>
          <AlertDescription className="space-y-2 mt-2">
            {lobby.myPendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs"
              >
                <div className="text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {inv.inviter.firstName} {inv.inviter.lastName}
                  </span>{' '}
                  le ha invitado a unirse al equipo{' '}
                  <span className="font-semibold text-foreground">{inv.team.name}</span>.
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRespondInvitation(inv.id, 'REJECT')}
                    className="h-7 px-2.5 text-xs gap-1 text-destructive hover:text-destructive"
                  >
                    <X className="w-3 h-3" />
                    Rechazar
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleRespondInvitation(inv.id, 'ACCEPT')}
                    className="h-7 px-2.5 text-xs gap-1"
                  >
                    <Check className="w-3 h-3" />
                    Aceptar
                  </Button>
                </div>
              </div>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {/* Distribucion en 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna Principal: Equipos */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Shield className="w-4 h-4 text-muted-foreground" />
              Equipos de la Partida ({teamsCount} / {lobby.match.maxTeams})
            </h2>
            <span className="text-xs text-muted-foreground">
              Máximo {lobby.match.maxTeamMembers} integrantes por equipo
            </span>
          </div>

          {lobby.teams.length === 0 ? (
            <Card className="rounded-xl border-dashed border-border bg-card">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Shield className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Aún no hay equipos creados
                </p>
                <p className="text-xs text-muted-foreground">
                  Cree un equipo para organizar a los participantes de la partida.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lobby.teams.map((team) => {
                const isMyTeam = myCurrentTeam?.id === team.id;
                const isFull = team.members.length >= lobby.match.maxTeamMembers;
                const canJoinThisTeam = isUserUnassigned && !isFull;

                return (
                  <Card
                    key={team.id}
                    className={`rounded-xl flex flex-col justify-between bg-card shadow-sm transition-all ${
                      isMyTeam ? 'border-primary ring-1 ring-primary' : 'border-border'
                    }`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base font-semibold tracking-tight truncate">
                          {team.name}
                        </CardTitle>
                        <Badge
                          variant={isFull ? 'destructive' : isMyTeam ? 'default' : 'outline'}
                          className="text-xs tabular-nums"
                        >
                          {team.members.length} / {lobby.match.maxTeamMembers}
                        </Badge>
                      </div>
                      <CardDescription className="text-xs">
                        {isMyTeam ? 'Tu equipo actual' : 'Equipo participante'}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-2 flex-1">
                      <div className="space-y-1.5">
                        {team.members.map((member) => (
                          <div
                            key={member.participantId}
                            className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-md border border-border bg-muted/40"
                          >
                            <span className="font-medium text-foreground truncate">
                              {member.firstName} {member.lastName}
                              {member.userId === user?.id && (
                                <span className="ml-1.5 text-[11px] text-muted-foreground font-normal">(Tú)</span>
                              )}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {member.role}
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>

                    <CardFooter className="pt-3 border-t border-border">
                      {isMyTeam ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleLeaveTeam(team.id)}
                          className="w-full h-8 text-xs text-destructive hover:text-destructive"
                        >
                          Salir del equipo
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canJoinThisTeam}
                          onClick={() => handleJoinTeam(team.id)}
                          className="w-full h-8 text-xs"
                        >
                          {isFull ? 'Equipo lleno' : 'Unirse a este equipo'}
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Panel Lateral Derecho: Participantes Sin Equipo */}
        <div className="space-y-4">
          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  Usuarios sin equipo
                </span>
                <Badge variant="outline" className="text-xs tabular-nums">
                  {lobby.unassignedParticipants.length}
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Participantes en la sala que aún no eligen equipo.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-2 max-h-[480px] overflow-y-auto">
              {lobby.unassignedParticipants.length === 0 ? (
                <p className="text-center py-6 text-xs text-muted-foreground">
                  Todos los participantes tienen equipo asignado.
                </p>
              ) : (
                lobby.unassignedParticipants.map((p: LobbyParticipant) => {
                  const isSelf = p.userId === user?.id;
                  const canInvite =
                    !!myCurrentTeam &&
                    myCurrentTeam.members.length < lobby.match.maxTeamMembers &&
                    !isSelf;

                  return (
                    <div
                      key={p.participantId}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-border text-xs bg-muted/30"
                    >
                      <div className="truncate mr-2">
                        <span className="font-medium text-foreground">
                          {p.firstName} {p.lastName}
                        </span>
                        {isSelf && <span className="ml-1 text-muted-foreground">(Tú)</span>}
                        <div className="text-[10px] text-muted-foreground font-mono truncate">
                          {p.email}
                        </div>
                      </div>

                      {canInvite && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleInviteUser(myCurrentTeam.id, p.userId)}
                          className="h-7 px-2.5 text-xs gap-1 shrink-0"
                          title="Invitar a mi equipo"
                        >
                          <UserPlus className="w-3 h-3" />
                          Invitar
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal para creacion de equipo */}
      <Dialog open={isTeamModalOpen} onOpenChange={setIsTeamModalOpen}>
        <DialogContent className="sm:max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">Crear Nuevo Equipo</DialogTitle>
            <DialogDescription className="text-xs">
              Ingrese el nombre del equipo. Usted será asignado a él automáticamente.
            </DialogDescription>
          </DialogHeader>

          {teamError && (
            <Alert variant="destructive" className="text-xs">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{teamError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2 py-2">
            <Label htmlFor="team-name" className="text-xs">Nombre del Equipo</Label>
            <Input
              id="team-name"
              placeholder="Ej. Los Exploradores"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsTeamModalOpen(false)} disabled={teamActionLoading}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleCreateTeam} disabled={teamActionLoading}>
              {teamActionLoading ? 'Creando...' : 'Crear Equipo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MatchLobbyPage;
