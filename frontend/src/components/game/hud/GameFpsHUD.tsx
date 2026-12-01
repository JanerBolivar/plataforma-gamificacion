import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';

export interface GameFpsHUDProps {
  className?: string;
}

/**
 * Indicador flotante en tiempo real de cuadros por segundo (FPS) para los entornos 3D.
 */
export const GameFpsHUD: React.FC<GameFpsHUDProps> = ({ className = '' }) => {
  const [fps, setFps] = useState<number>(60);

  useEffect(() => {
    let animationFrameId = 0;
    let frameCount = 0;
    let lastTime = performance.now();

    const measure = (now: number) => {
      frameCount += 1;
      const elapsed = now - lastTime;

      if (elapsed >= 500) {
        const currentFps = Math.round((frameCount * 1000) / elapsed);
        setFps(currentFps);
        frameCount = 0;
        lastTime = now;
      }

      animationFrameId = requestAnimationFrame(measure);
    };

    animationFrameId = requestAnimationFrame(measure);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const fpsColorClass =
    fps >= 50
      ? 'text-emerald-400'
      : fps >= 30
      ? 'text-amber-400'
      : 'text-red-400';

  return (
    <div className={`absolute top-4 left-4 z-40 pointer-events-none select-none ${className}`}>
      <div className="bg-slate-900/85 backdrop-blur-md border border-slate-800 text-slate-300 px-3 py-1.5 rounded-md text-[11px] font-mono shadow-md flex items-center gap-1.5">
        <Activity className={`w-3.5 h-3.5 ${fpsColorClass}`} />
        <span className="text-slate-400">[FPS]</span>
        <strong className={`tabular-nums ${fpsColorClass}`}>{fps}</strong>
      </div>
    </div>
  );
};
