import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BrandLogo, useBrand } from '../brand';
import { CURVE_AREA_D, CURVE_D, PlaneShape, VB_H, VB_W, pointOnCurve } from './PlaneGraphics';

interface SplashScreenProps {
  onFinish?: () => void;
  isReplay?: boolean;
}

const STEPS = [
  { label: 'Securing connection', threshold: 25 },
  { label: 'Loading your account', threshold: 55 },
  { label: 'Connecting to game server', threshold: 85 },
  { label: 'Ready for take-off', threshold: 100 },
];

/**
 * Aviator style loading screen: a plane takes off along the flight curve while the multiplier climbs,
 * and the progress bar shows the real loading state. When it reaches 100% the plane flies out of the screen.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, isReplay = false }) => {
  const { brand } = useBrand();
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);

  const stars = useMemo(
    () =>
      Array.from({ length: 36 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 70,
        size: Math.random() * 2 + 1,
        delay: Math.random() * 3,
        dur: 1.8 + Math.random() * 2.5,
      })),
    []
  );

  useEffect(() => {
    const start = performance.now();
    const duration = isReplay ? 2400 : 3000;
    let raf = 0;
    let finished = false;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100 && !finished) {
        finished = true;
        setTimeout(() => {
          setIsExiting(true);
          setTimeout(() => {
            setIsRemoved(true);
            if (onFinish) onFinish();
          }, 650);
        }, 280);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onFinish, isReplay]);

  const handleSkip = () => {
    setProgress(100);
    setIsExiting(true);
    setTimeout(() => {
      setIsRemoved(true);
      if (onFinish) onFinish();
    }, 450);
  };

  if (isRemoved) return null;

  // plane position: slow start, then speeding up like a real take-off
  const raw = progress / 100;
  const p = raw * raw * (3 - 1.6 * raw) * 0.62 + raw * 0.38;
  const pt = pointOnCurve(Math.min(1, p));
  const mult = (1 + p * p * 11).toFixed(2);
  const step = STEPS.find((s) => progress <= s.threshold) || STEPS[STEPS.length - 1];
  const finishing = raw >= 0.995;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={isExiting ? { opacity: 0, scale: 1.05 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      className="fixed inset-0 z-[100000] overflow-hidden select-none bg-[#07080d]"
    >
      {/* sky glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_100%,rgba(229,5,57,0.38),transparent_55%),radial-gradient(ellipse_at_85%_0%,rgba(245,158,11,0.12),transparent_50%)]" />

      {/* rotating sun rays */}
      <div
        className="absolute left-[-35%] bottom-[-35%] w-[170%] aspect-square rays-spin opacity-80"
        style={{
          background:
            'repeating-conic-gradient(from 0deg at 50% 50%, rgba(229,5,57,0.13) 0deg 7deg, transparent 7deg 16deg)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 0%, transparent 62%)',
          maskImage: 'radial-gradient(circle at 50% 50%, #000 0%, transparent 62%)',
        }}
      />

      {/* stars */}
      {stars.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full bg-white twinkle"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}

      {/* clouds */}
      <div className="absolute top-[22%] left-0 w-40 h-10 rounded-full bg-white/[0.06] blur-xl cloud-drift" style={{ animationDuration: '14s' }} />
      <div className="absolute top-[46%] left-0 w-56 h-12 rounded-full bg-white/[0.05] blur-xl cloud-drift" style={{ animationDuration: '19s', animationDelay: '-7s' }} />
      <div className="absolute top-[64%] left-0 w-44 h-10 rounded-full bg-white/[0.05] blur-xl cloud-drift" style={{ animationDuration: '23s', animationDelay: '-13s' }} />

      <div className="relative z-10 h-full max-w-[480px] mx-auto flex flex-col px-5 pt-5 pb-8">
        {/* top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full pl-2 pr-3 py-1.5 backdrop-blur">
            <BrandLogo className="w-5 h-5 object-contain rounded" />
            <span className="text-[11px] font-black tracking-wider text-white/90 uppercase">{brand.name}</span>
          </div>
          <button
            onClick={handleSkip}
            className="text-[11px] font-bold text-white/60 hover:text-white bg-white/5 border border-white/10 rounded-full px-3 py-1.5 transition active:scale-95"
          >
            Skip
          </button>
        </div>

        {/* brand */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mt-7"
        >
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-[#ff2a50] to-[#a30023] p-[2px] shadow-[0_0_40px_rgba(229,5,57,0.55)]">
            <div className="w-full h-full rounded-[14px] bg-[#12131a] flex items-center justify-center overflow-hidden">
              <BrandLogo className="w-11 h-11 object-contain" />
            </div>
          </div>
          <h1 className="mt-3 text-2xl font-black italic tracking-wide text-white drop-shadow-[0_2px_14px_rgba(229,5,57,0.6)]">
            {brand.name}
          </h1>
          {brand.tagline && <p className="text-[11px] text-gray-400 font-semibold mt-1 tracking-wide">{brand.tagline}</p>}
        </motion.div>

        {/* flight scene */}
        <div className="flex-1 flex items-center justify-center min-h-0">
          <div className="relative w-full" style={{ aspectRatio: `${VB_W} / ${VB_H}`, maxHeight: '100%' }}>
            <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="absolute inset-0 w-full h-full overflow-visible">
              <defs>
                <linearGradient id="spArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#e50539" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#e50539" stopOpacity="0" />
                </linearGradient>
                <clipPath id="spClip">
                  <rect x="0" y="0" width={Math.max(1, pt.x)} height={VB_H} />
                </clipPath>
              </defs>
              {[0.25, 0.5, 0.75].map((g) => (
                <line key={g} x1="4" x2={VB_W} y1={VB_H * g} y2={VB_H * g} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 6" />
              ))}
              <line x1="4" y1={VB_H - 4} x2={VB_W} y2={VB_H - 4} stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
              <line x1="4" y1="0" x2="4" y2={VB_H - 4} stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
              <path d={CURVE_AREA_D} fill="url(#spArea)" clipPath="url(#spClip)" />
              <path
                d={CURVE_D}
                fill="none"
                stroke="#ff2a50"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - Math.min(1, p)}
                style={{ filter: 'drop-shadow(0 0 7px rgba(255,42,80,0.95))' }}
              />
              <g
                transform={`translate(${pt.x + (finishing ? 40 : 0)},${pt.y - (finishing ? 30 : 0)}) rotate(${pt.angle})`}
                style={{ transition: finishing ? 'transform 0.45s ease-in' : undefined }}
              >
                <PlaneShape scale={1.1} />
              </g>
            </svg>

            {/* multiplier */}
            <div className="absolute left-0 right-0 top-[14%] flex flex-col items-center pointer-events-none">
              <span className="font-black italic text-[56px] leading-none text-white tabular-nums drop-shadow-[0_0_22px_rgba(255,42,80,0.75)]">
                {mult}
                <span className="text-4xl text-[#ff5c7a]">x</span>
              </span>
              <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[3px] text-white/40">Taking off</span>
            </div>
          </div>
        </div>

        {/* progress */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-bold text-white/80">{step.label}…</span>
            <span className="text-[12px] font-black text-[#ff5c7a] tabular-nums">{Math.floor(progress)}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#a30023] via-[#ff2a50] to-[#ffb020] shadow-[0_0_14px_rgba(255,42,80,0.8)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-4 flex items-center justify-center gap-4 text-[10px] font-bold uppercase tracking-wider text-white/35">
            <span>Secure</span>
            <span className="w-1 h-1 rounded-full bg-white/25" />
            <span>Fast</span>
            <span className="w-1 h-1 rounded-full bg-white/25" />
            <span>Fair play</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
