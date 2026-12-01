import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  Gamepad2,
  BookOpen,
  Users,
  Trophy,
  Sparkles,
  ArrowRight,
  Shield,
  Compass,
  Layers,
  Cpu,
  LogIn,
  CheckCircle2,
  Target,
  TrendingUp,
  School,
  Flame,
  Award,
  ArrowUpRight,
} from 'lucide-react';

const GAME_FLOW_STEPS = [
  {
    num: '01',
    badge: 'Paso 1 · Lobby',
    badgeVariant: 'secondary' as const,
    shortTitle: 'Crear Partida y Equipos',
    title: 'Creación de Partida y Conformación de Equipos',
    description:
      'Todo inicia en el Lobby de Partidas: un creador configura la sala (entre 2 y 6 equipos) mientras los participantes eligen su avatar 3D, crean escuadras o envían invitaciones.',
    bullets: [
      'Configuración flexible de salas para 2 a 6 equipos colaborativos.',
      'Sistema de invitaciones en tiempo real para asignar integrantes sin equipo.',
      'Validación automática de mínimo 2 equipos listos antes de iniciar.',
    ],
  },
  {
    num: '02',
    badge: 'Paso 2 · Etapa 1',
    badgeVariant: 'success' as const,
    shortTitle: 'La Isla del Pantano',
    title: 'Exploración en La Isla del Pantano',
    description:
      'Al iniciar la partida, los equipos ingresan a un escenario exterior de 600m² rodeado de agua y niebla crepuscular para recolectar tarjetas clave de Océano Azul y Rojo.',
    bullets: [
      'Avatares humanoides con animaciones fluidas (caminar, correr, saltar).',
      'Físicas precisas con colisiones BVH y prevención de caídas al agua.',
      'Activación del portal de teletransporte al completar las tarjetas del equipo.',
    ],
  },
  {
    num: '03',
    badge: 'Paso 3 · Etapa 2',
    badgeVariant: 'warning' as const,
    shortTitle: 'La Carpa del Circo',
    title: 'Desafío por Turnos en El Circo',
    description:
      'Dentro de la carpa circense, el representante de cada equipo reclama un atril (1 al 6). Por turnos giran la ruleta central para avanzar en el tablero.',
    bullets: [
      'Cartas Pregunta y retos Adivínalo con deliberación grupal cronometrada.',
      'Tiburones Rojos y Azules que modifican oportunidades y estrategias de turno.',
      'La meta otorga 1 oportunidad adicional hasta alcanzar las 3 de la victoria.',
    ],
  },
  {
    num: '04',
    badge: 'Paso 4 · Premiación',
    badgeVariant: 'default' as const,
    shortTitle: 'La Tarima de Campeones',
    title: 'Teletransportación a la Tarima de Campeones',
    description:
      'Cuando un equipo completa las 3 oportunidades (o lidera el marcador al agotarse el tiempo), todos los jugadores son teletransportados a la isla flotante de premiación.',
    bullets: [
      'El equipo ganador aparece sobre el escenario central rodeado de confeti.',
      'Los demás participantes observan la celebración desde la plaza exterior.',
      'Cuenta regresiva de celebración sincronizada en tiempo real para toda la sala.',
    ],
  },
  {
    num: '05',
    badge: 'Paso 5 · Cierre',
    badgeVariant: 'outline' as const,
    shortTitle: 'Historial y Resultados',
    title: 'Finalización, Podio e Historial de Partida',
    description:
      'Al concluir la premiación, la partida cierra automáticamente y persiste toda la trazabilidad para consulta de estudiantes y docentes.',
    bullets: [
      'Registro automático en la pestaña Historial de Participación del Lobby.',
      'Detalle completo de podio, puntajes, oportunidades y casilla alcanzada.',
      'Duración total de la sesión e integrantes de cada equipo participante.',
    ],
  },
];

export const Home: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const worldSectionRef = useRef<HTMLElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [visibleStages, setVisibleStages] = useState<boolean[]>(() =>
    GAME_FLOW_STEPS.map(() => false)
  );
  const [activeStage, setActiveStage] = useState<number>(0);

  useEffect(() => {
    let rafId = 0;

    const updateScrollProgress = () => {
      const section = worldSectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;
      const totalDistance = rect.height + viewportHeight * 0.25;
      const current = viewportHeight * 0.65 - rect.top;
      const clamped = Math.max(0, Math.min(1, current / Math.max(1, totalDistance)));
      setScrollProgress(clamped);

      // Determina la etapa mas cercana al centro visual del viewport
      let closestIdx = 0;
      let minDistance = Infinity;
      const focusY = viewportHeight * 0.45;
      stageRefs.current.forEach((el, idx) => {
        if (!el) return;
        const elRect = el.getBoundingClientRect();
        const elCenter = elRect.top + elRect.height / 2;
        const dist = Math.abs(elCenter - focusY);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }
      });
      setActiveStage(closestIdx);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScrollProgress);
    };

    updateScrollProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idxAttr = entry.target.getAttribute('data-stage-index');
          if (idxAttr === null) return;
          const idx = parseInt(idxAttr, 10);
          if (entry.isIntersecting) {
            setVisibleStages((prev) => {
              if (prev[idx]) return prev;
              const next = [...prev];
              next[idx] = true;
              return next;
            });
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }
    );

    stageRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      observer.disconnect();
    };
  }, []);

  const scrollToStage = (index: number) => {
    stageRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
      {/* 1. Navbar Superior estilo shadcn */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Gamepad2 className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm tracking-tight text-foreground">
                Blue Ocean Frontier
              </span>
              <Badge variant="outline" className="hidden sm:inline-flex text-[10px] font-normal text-muted-foreground">
                UNIAMAZONIA &bull; GEMA
              </Badge>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground font-medium">
            <a href="#proyecto" className="hover:text-foreground transition-colors">
              El Proyecto
            </a>
            <a href="#alianza" className="hover:text-foreground transition-colors">
              Alianza
            </a>
            <a href="#metodologia" className="hover:text-foreground transition-colors">
              Metodología
            </a>
            <a href="#mundo3d" className="hover:text-foreground transition-colors">
              Cómo se Juega
            </a>
            <a href="#tecnologia" className="hover:text-foreground transition-colors">
              Tecnología
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Separator orientation="vertical" className="h-4 mx-1 hidden sm:block" />
            {user ? (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/welcome')}
                  className="hidden sm:inline-flex text-xs h-8"
                >
                  Mi Avatar
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/matches')}
                  className="gap-1.5 text-xs h-8 font-medium"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Ir al Lobby
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={() => navigate('/login')}
                className="gap-1.5 text-xs h-8 font-medium"
              >
                <LogIn className="w-3.5 h-3.5" />
                Iniciar Sesión
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative border-b border-border py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
            <School className="w-3.5 h-3.5 text-foreground" />
            <span>Universidad de la Amazonia &bull; Laboratorio de Lúdica GEMA</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground max-w-4xl mx-auto leading-[1.1]">
            Blue Ocean Frontier:{' '}
            <span className="text-muted-foreground font-semibold block sm:inline">
              &ldquo;Crea tu propio océano&rdquo;
            </span>
          </h1>

          <p className="text-sm sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Plataforma virtual inmersiva en tres dimensiones para la apropiación dinámica de la{' '}
            <strong className="text-foreground font-medium">Estrategia del Océano Azul</strong>, formulación de modelos de negocio innovadores y evaluación cooperativa en tiempo real.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {user ? (
              <Button
                size="lg"
                onClick={() => navigate('/matches')}
                className="h-10 px-6 gap-2 text-sm font-medium"
              >
                Acceder al Lobby de Partidas
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={() => navigate('/login')}
                className="h-10 px-6 gap-2 text-sm font-medium"
              >
                Ingresar a la Plataforma
                <LogIn className="w-4 h-4" />
              </Button>
            )}
            <Button size="lg" variant="outline" asChild className="h-10 px-6 text-sm font-medium">
              <a href="#metodologia" className="gap-2">
                <BookOpen className="w-4 h-4" />
                Explorar Metodología
              </a>
            </Button>
          </div>

          {/* KPI Cards estilo shadcn/blocks */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto pt-10 text-left">
            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                <span className="text-xs font-medium text-muted-foreground">Modalidad</span>
                <Badge variant="outline" className="text-[10px] font-normal gap-1">
                  <ArrowUpRight className="h-3 w-3" /> En vivo
                </Badge>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-lg font-semibold tracking-tight tabular-nums">Multijugador 3D</div>
                <p className="text-xs text-muted-foreground mt-1">Sincronización en tiempo real</p>
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                <span className="text-xs font-medium text-muted-foreground">Capacidad por Sala</span>
                <Badge variant="outline" className="text-[10px] font-normal">Salas</Badge>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-lg font-semibold tracking-tight tabular-nums">Hasta 6 Equipos</div>
                <p className="text-xs text-muted-foreground mt-1">Competencia colaborativa</p>
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                <span className="text-xs font-medium text-muted-foreground">Escuadras</span>
                <Badge variant="outline" className="text-[10px] font-normal">Límite</Badge>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-lg font-semibold tracking-tight tabular-nums">6 Usuarios / Equipo</div>
                <p className="text-xs text-muted-foreground mt-1">Deliberación y consenso</p>
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                <span className="text-xs font-medium text-muted-foreground">Arquitectura</span>
                <Badge variant="outline" className="text-[10px] font-normal">WebGL</Badge>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-lg font-semibold tracking-tight tabular-nums">Three.js & Colyseus</div>
                <p className="text-xs text-muted-foreground mt-1">Colisiones BVH a 60 FPS</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 3. Seccion: Que es el Proyecto y su Proposito */}
      <section id="proyecto" className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <Badge variant="secondary" className="text-xs">
            Propósito Formativo
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Transformando la Teoría Estratégica en Acción Vivencial
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            La plataforma supera los límites de la enseñanza magistral unidireccional. A través de un mundo tridimensional interactivo, los estudiantes encarnan avatares y toman decisiones gerenciales en tiempo real.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                  <Compass className="w-4 h-4" />
                </div>
                <CardTitle className="text-base font-semibold tracking-tight leading-snug">
                  Inmersión y Exploración 3D
                </CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Entornos virtuales detallados donde los equipos exploran islas, recolectan tarjetas de conceptos clave y desbloquean portales de conocimiento.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                  <Users className="w-4 h-4" />
                </div>
                <CardTitle className="text-base font-semibold tracking-tight leading-snug">
                  Cooperación y Competencia Sana
                </CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Mecánicas multijugador sincronizadas que exigen deliberación interna entre compañeros de equipo para contestar preguntas y ganar oportunidades.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                  <Trophy className="w-4 h-4" />
                </div>
                <CardTitle className="text-base font-semibold tracking-tight leading-snug">
                  Evaluación Formativa y Trazabilidad
                </CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Monitoreo continuo de respuestas, puntajes acumulados, avances en el tablero y persistencia histórica de cada partida para retroalimentación docente.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* 4. Seccion: Alianza Institucional y Laboratorio de Ludica */}
      <section id="alianza" className="py-16 sm:py-24 bg-muted/30 border-y border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="space-y-4 lg:max-w-xl">
              <Badge variant="outline" className="text-xs">
                Alianza Académica
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                Desarrollo en conjunto con el Laboratorio de Lúdica UNIAMAZONIA &bull; GEMA
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Este proyecto representa el resultado de la sinergia entre el{' '}
                <strong className="text-foreground font-medium">Laboratorio de Lúdica UNIAMAZONIA - GEMA</strong>{' '}
                (Grupo De Estudios De Futuro En El Mundo Amazónico) y la innovación de software en la{' '}
                <strong className="text-foreground font-medium">Universidad de la Amazonia</strong> en Florencia, Caquetá, Colombia.
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                El Laboratorio aportó la fundamentación pedagógica, la estructuración de formatos de juego, las matrices evaluativas y las dinámicas lúdicas basadas en el libro de W. Chan Kim y Renée Mauborgne, transformando los modelos teóricos de los océanos azules en reglas de juego medibles.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-foreground" />
                  <span>Validado en aulas universitarias</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-foreground" />
                  <span>Pedagogía activa y lúdica</span>
                </div>
              </div>
            </div>

            {/* Ficha de Autor y Direccion Tecnica */}
            <Card className="w-full lg:max-w-md rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="flex flex-row items-center gap-3.5 border-b border-border pb-4">
                <div className="w-11 h-11 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-semibold text-base shrink-0">
                  JM
                </div>
                <div className="space-y-0.5">
                  <CardTitle className="text-base font-semibold tracking-tight">
                    Janer Fabián Muñoz Bolívar
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Director Técnico &amp; Desarrollador Principal
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5 text-xs text-muted-foreground">
                <p className="flex items-center gap-2.5">
                  <Award className="w-3.5 h-3.5 text-foreground flex-shrink-0" />
                  <span>Ingeniero de Sistemas</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Cpu className="w-3.5 h-3.5 text-foreground flex-shrink-0" />
                  <span>Consultor de Software e Infraestructura</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <TrendingUp className="w-3.5 h-3.5 text-foreground flex-shrink-0" />
                  <span>Maestrante en Analítica de Datos</span>
                </p>
                <Separator className="my-2" />
                <p className="flex items-center gap-2.5">
                  <School className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <span>Universidad de la Amazonia &bull; Florencia, Caquetá</span>
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 5. Seccion Metodologia Pedagogica: Estrategia del Oceano Azul */}
      <section id="metodologia" className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <Badge variant="secondary" className="text-xs">
            Fundamento Metodológico
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Estrategia del Océano Azul en el Aula
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Basada en la teoría de W. Chan Kim y Renée Mauborgne y el caso paradigmático del{' '}
            <strong className="text-foreground font-medium">Cirque du Soleil</strong> concebido por Guy Laliberté: la única manera de vencer a la competencia es dejar de tratar de vencerla.
          </p>
        </div>

        {/* Comparativa: Oceano Rojo vs Oceano Azul */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <Flame className="w-4 h-4 text-red-500" />
                  Océanos Rojos
                </CardTitle>
              </div>
              <CardDescription className="text-xs pt-1">
                El espacio conocido de mercado saturado y guerra de precios.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5 text-xs text-muted-foreground">
              <p className="flex items-start gap-2">
                <span className="text-red-500 font-semibold">&bull;</span>
                <span>Competir en el espacio de mercado existente.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-red-500 font-semibold">&bull;</span>
                <span>Explotar la demanda existente y luchar por cuota de mercado.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-red-500 font-semibold">&bull;</span>
                <span>Enfocarse en vencer a los rivales a través de la imitación.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-red-500 font-semibold">&bull;</span>
                <span>Elegir entre la disyuntiva de valor o bajo costo.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-red-500 font-semibold">&bull;</span>
                <span>Los productos se commoditizan y tiñen de sangre las aguas.</span>
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <Sparkles className="w-4 h-4 text-sky-500" />
                  Océanos Azules
                </CardTitle>
              </div>
              <CardDescription className="text-xs pt-1">
                El espacio inexplorado donde se crea nueva demanda y rentabilidad.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5 text-xs text-muted-foreground">
              <p className="flex items-start gap-2">
                <span className="text-sky-500 font-semibold">&bull;</span>
                <span>Crear un espacio sin competencia en el mercado.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-sky-500 font-semibold">&bull;</span>
                <span>Generar y capturar nueva demanda no aprovechada.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-sky-500 font-semibold">&bull;</span>
                <span>Hacer que la competencia pierda toda relevancia e importancia.</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-sky-500 font-semibold">&bull;</span>
                <span>Romper la disyuntiva de valor y costo (diferenciación y bajo costo).</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-sky-500 font-semibold">&bull;</span>
                <span>Innovación en valor orientada a una experiencia superior.</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Matriz de las Cuatro Acciones (ERIC) */}
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <h3 className="text-xl font-semibold tracking-tight">Matriz de las Cuatro Acciones (E.R.I.C.)</h3>
            <p className="text-xs text-muted-foreground">
              Herramienta central de reconstrucción estratégica aplicada al caso del Circo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 space-y-2">
                <Badge variant="destructive" className="w-fit text-[10px] uppercase tracking-wider">
                  Eliminar
                </Badge>
                <CardTitle className="text-sm font-semibold">¿Qué eliminar por completo?</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  Variables sobre las que la industria compite tradicionalmente: espectáculos con animales, pistas múltiples, estrellas del circo y concesiones en pasillos.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 space-y-2">
                <Badge variant="warning" className="w-fit text-[10px] uppercase tracking-wider">
                  Reducir
                </Badge>
                <CardTitle className="text-sm font-semibold">¿Qué reducir por debajo?</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  Variables que encarecen sin aportar valor excepcional: humor simple, payasos tradicionales, suspenso y peligro innecesario.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 space-y-2">
                <Badge variant="secondary" className="w-fit text-[10px] uppercase tracking-wider">
                  Incrementar
                </Badge>
                <CardTitle className="text-sm font-semibold">¿Qué incrementar por encima?</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  Variables que elevan la calidad: un solo escenario central refinado, asientos confortables, simplicidad logística y ambiente de prestigio.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="rounded-xl border-border bg-card shadow-sm">
              <CardHeader className="p-4 space-y-2">
                <Badge variant="success" className="w-fit text-[10px] uppercase tracking-wider">
                  Crear
                </Badge>
                <CardTitle className="text-sm font-semibold">¿Qué incorporar o crear?</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  Factores inéditos en la industria: producciones artísticas con argumento y tema central, música y danza en vivo, iluminación teatral y múltiples espectáculos.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>

        {/* Secuencia Estrategica Correcta */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-foreground" />
              <CardTitle className="text-base font-semibold tracking-tight">
                Secuencia Estratégica para Confirmar la Viabilidad
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Para garantizar que una idea de océano azul sea comercialmente viable y sostenible, los equipos deben evaluar secuencialmente cuatro oportunidades en el juego:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-lg border border-border bg-muted/40 space-y-1">
                <span className="font-semibold text-foreground block">1. Utilidad Comprador</span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  ¿Ofrece una utilidad excepcional que atraiga al grueso de los compradores?
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-border bg-muted/40 space-y-1">
                <span className="font-semibold text-foreground block">2. Precio Estratégico</span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  ¿Es un precio accesible para la masa de clientes con capacidad de pago?
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-border bg-muted/40 space-y-1">
                <span className="font-semibold text-foreground block">3. Costo Objetivo</span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  ¿Permite obtener rentabilidad sana sin que el costo determine el precio?
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-border bg-muted/40 space-y-1">
                <span className="font-semibold text-foreground block">4. Adopción</span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  ¿Se identificaron y superaron los obstáculos y barreras organizacionales?
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 6. Seccion: Flujo completo de una partida (Animacion con scroll vertical) */}
      <section
        id="mundo3d"
        ref={worldSectionRef}
        className="py-20 sm:py-28 bg-muted/30 border-y border-border"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Columna izquierda fija durante el scroll */}
            <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
              <div className="space-y-3">
                <Badge variant="outline" className="text-xs">
                  Recorrido de la Partida
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Paso a Paso: De la Sala al Podio Final
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Sigue el ciclo completo de una partida en Blue Ocean Frontier, desde la creación de equipos hasta la premiación y el registro histórico.
                </p>
              </div>

              {/* Indicador interactivo de progreso vertical */}
              <div className="hidden lg:block space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                  <span>Progreso del recorrido</span>
                  <span className="tabular-nums">{Math.round(scrollProgress * 100)}%</span>
                </div>
                <div className="h-1 w-full rounded-full bg-border overflow-hidden">
                  <div
                    className="h-full bg-primary transition-[width] duration-150 ease-out"
                    style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                  />
                </div>

                <div className="space-y-1.5 pt-2">
                  {GAME_FLOW_STEPS.map((step, idx) => {
                    const isActive = activeStage === idx;
                    return (
                      <button
                        key={step.num}
                        type="button"
                        onClick={() => scrollToStage(idx)}
                        className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all duration-300 ${
                          isActive
                            ? 'border-primary/60 bg-card text-foreground shadow-sm'
                            : 'border-transparent bg-transparent text-muted-foreground hover:bg-card/50 hover:border-border'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-mono font-semibold transition-colors ${
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {step.num}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                            {step.badge}
                          </span>
                          <span className="block text-xs font-semibold truncate">{step.shortTitle}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Columna derecha: Linea de tiempo vertical animada al hacer scroll */}
            <div className="lg:col-span-7 relative pl-7 sm:pl-10">
              {/* Riel vertical de fondo */}
              <div className="absolute left-3 sm:left-4 top-4 bottom-4 w-px bg-border" aria-hidden="true" />
              {/* Riel de progreso animado con el scroll */}
              <div
                className="absolute left-3 sm:left-4 top-4 w-px bg-primary transition-[height] duration-150 ease-out origin-top"
                style={{ height: `calc(${Math.min(100, Math.round(scrollProgress * 100))}% - 2rem)` }}
                aria-hidden="true"
              />

              <div className="space-y-10 lg:space-y-14">
                {GAME_FLOW_STEPS.map((step, idx) => {
                  const isVisible = visibleStages[idx];
                  const isActive = activeStage === idx;

                  return (
                    <div
                      key={step.num}
                      ref={(el) => {
                        stageRefs.current[idx] = el;
                      }}
                      data-stage-index={idx}
                      className={`relative transition-all duration-700 ease-out ${
                        isVisible
                          ? 'opacity-100 translate-y-0 scale-100'
                          : 'opacity-0 translate-y-10 scale-[0.98]'
                      }`}
                    >
                      <div
                        className={`absolute -left-7 sm:-left-10 top-6 flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-full border text-[10px] sm:text-xs font-mono font-semibold transition-all duration-500 ${
                          isVisible
                            ? isActive
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm scale-110'
                              : 'bg-card text-foreground border-primary/50'
                            : 'bg-muted text-muted-foreground border-border'
                        }`}
                      >
                        {step.num}
                      </div>

                      <Card
                        className={`rounded-xl bg-card shadow-sm transition-all duration-500 ${
                          isActive ? 'border-primary/60 shadow-md' : 'border-border'
                        }`}
                      >
                        <CardHeader className="space-y-2">
                          <Badge variant={step.badgeVariant} className="w-fit text-[11px]">
                            {step.badge}
                          </Badge>
                          <CardTitle className="text-lg font-semibold tracking-tight">
                            {step.title}
                          </CardTitle>
                          <CardDescription className="text-xs leading-relaxed">
                            {step.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="text-xs text-muted-foreground space-y-2.5">
                            {step.bullets.map((item, itemIdx) => (
                              <li
                                key={item}
                                style={{ transitionDelay: `${(itemIdx + 1) * 100}ms` }}
                                className={`flex items-center gap-2 transition-all duration-500 ${
                                  isVisible
                                    ? 'opacity-100 translate-x-0'
                                    : 'opacity-0 -translate-x-3'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-foreground flex-shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Seccion: Tecnologia y Rendimiento */}
      <section id="tecnologia" className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <Badge variant="secondary" className="text-xs">
            Arquitectura de Software
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Diseñada para Alto Rendimiento en Salas de Cómputo
          </h2>
          <p className="text-sm text-muted-foreground">
            Optimizada minuciosamente para ejecutar fluidamente en computadores estándar y redes académicas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <Cpu className="w-4 h-4 text-foreground" />
                </div>
                <CardTitle className="text-sm font-semibold leading-snug">Three.js &amp; BVH</CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Árboles BVH acelerados con three-mesh-bvh para colisiones físicas sólidas a 60 FPS sin sobrecargar la CPU.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <Layers className="w-4 h-4 text-foreground" />
                </div>
                <CardTitle className="text-sm font-semibold leading-snug">Colyseus Multiplayer</CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Sincronización autoritativa en tiempo real por WebSockets para avatares, ruleta, turnos y marcadores.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <Sparkles className="w-4 h-4 text-foreground" />
                </div>
                <CardTitle className="text-sm font-semibold leading-snug">Web Audio Procedural</CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Sintetizador procedural nativo vía Web Audio API: pisadas, saltos y fanfarrias sin descargar megabytes de audio.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="rounded-xl border-border bg-card shadow-sm">
            <CardHeader className="p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <Shield className="w-4 h-4 text-foreground" />
                </div>
                <CardTitle className="text-sm font-semibold leading-snug">Microsoft Entra ID</CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Autenticación institucional OAuth 2.0 / OIDC con emisión de tokens JWT seguros en cookies HttpOnly.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* 8. Footer Institucional */}
      <footer className="mt-auto border-t border-border bg-background py-10 px-4 sm:px-6 text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="font-semibold text-foreground">Universidad de la Amazonia</span>
              <span>&bull;</span>
              <span className="font-medium text-foreground">Laboratorio de Lúdica GEMA</span>
            </div>
            <p>
              Desarrollado y dirigido por <strong className="text-foreground font-medium">Janer Fabián Muñoz Bolívar</strong>
            </p>
            <p>
              Florencia, Caquetá, Colombia &bull; {new Date().getFullYear()}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('/matches')}
                className="text-xs h-8"
              >
                Lobby de Partidas
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => navigate('/login')}
                className="text-xs h-8"
              >
                Iniciar Sesión
              </Button>
            )}
            <Button size="sm" variant="ghost" asChild className="text-xs h-8 text-muted-foreground">
              <a href="#proyecto">Volver arriba</a>
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
