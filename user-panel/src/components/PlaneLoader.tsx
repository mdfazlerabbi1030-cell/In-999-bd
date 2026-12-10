import React, { useEffect, useId, useState } from 'react';
import { CURVE_AREA_D, CURVE_D, PlaneShape, VB_H, VB_W, pointOnCurve } from './PlaneGraphics';

/** Looping progress value 0..1 (requestAnimationFrame). */
const useLoop = (duration: number) => {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      setT(((now - t0) % duration) / duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration]);
  return t;
};

interface PlaneLoaderProps {
  className?: string;
  showMult?: boolean;
  duration?: number;
}

/** A plane that keeps taking off along the Aviator curve while something is loading. */
export const PlaneLoader: React.FC<PlaneLoaderProps> = ({ className = 'w-48 h-28', showMult = true, duration = 2400 }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const t = useLoop(duration);
  const fly = Math.min(1, t / 0.78);
  const p = fly * fly * (3 - 2 * fly);
  const pt = pointOnCurve(p);
  const fade = t > 0.78 ? Math.max(0, 1 - (t - 0.78) / 0.12) : Math.min(1, t / 0.06);
  const mult = (1 + p * p * 7).toFixed(2);

  return (
    <div className={`relative ${className}`}>
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`area${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e50539" stopOpacity="0.5" />
            <stop offset="1" stopColor="#e50539" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`clip${uid}`}>
            <rect x="0" y="0" width={Math.max(1, pt.x)} height={VB_H} />
          </clipPath>
        </defs>
        <line x1="4" y1={VB_H - 4} x2={VB_W} y2={VB_H - 4} stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
        <line x1="4" y1="0" x2="4" y2={VB_H - 4} stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
        <g opacity={fade}>
          <path d={CURVE_AREA_D} fill={`url(#area${uid})`} clipPath={`url(#clip${uid})`} />
          <path
            d={CURVE_D}
            fill="none"
            stroke="#ff2a50"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - p}
            style={{ filter: 'drop-shadow(0 0 6px rgba(255,42,80,0.9))' }}
          />
          <g transform={`translate(${pt.x},${pt.y}) rotate(${pt.angle})`}>
            <PlaneShape scale={0.95} />
          </g>
        </g>
      </svg>
      {showMult && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ opacity: fade }}>
          <span className="font-black italic text-white text-3xl tabular-nums drop-shadow-[0_0_12px_rgba(255,42,80,0.8)]">{mult}x</span>
        </div>
      )}
    </div>
  );
};
