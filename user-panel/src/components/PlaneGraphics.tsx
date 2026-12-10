import React from 'react';

/** Shared "Aviator" artwork: the flight curve + the plane. Used by the splash screen, loaders and home card. */
export const VB_W = 360;
export const VB_H = 220;

const P0 = { x: 8, y: 206 };
const P1 = { x: 140, y: 206 };
const P2 = { x: 255, y: 160 };
const P3 = { x: 346, y: 26 };

export const CURVE_D = `M${P0.x},${P0.y} C${P1.x},${P1.y} ${P2.x},${P2.y} ${P3.x},${P3.y}`;
export const CURVE_AREA_D = `${CURVE_D} L${P3.x},${VB_H} L${P0.x},${VB_H} Z`;

/** Point + tangent angle (degrees) on the flight curve, t in [0,1]. */
export const pointOnCurve = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  const u = 1 - c;
  const x = u * u * u * P0.x + 3 * u * u * c * P1.x + 3 * u * c * c * P2.x + c * c * c * P3.x;
  const y = u * u * u * P0.y + 3 * u * u * c * P1.y + 3 * u * c * c * P2.y + c * c * c * P3.y;
  const dx = 3 * u * u * (P1.x - P0.x) + 6 * u * c * (P2.x - P1.x) + 3 * c * c * (P3.x - P2.x);
  const dy = 3 * u * u * (P1.y - P0.y) + 6 * u * c * (P2.y - P1.y) + 3 * c * c * (P3.y - P2.y);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
};

/** The plane drawn around (0,0), facing right. Meant to be placed inside an <svg>. */
export const PlaneShape: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <g transform={`scale(${scale})`}>
    <path d="M-34 -2 L-41 -19 L-26 -19 L-17 -3 Z" fill="#b8001f" />
    <path d="M-32 3 L-43 9 L-24 10 Z" fill="#8f0018" />
    <path d="M-4 -5 L15 -5 L5 -22 L-10 -22 Z" fill="#ff2a50" opacity="0.9" />
    <path d="M-36 2 C-36 -4 -24 -7 -6 -7 L22 -7 C34 -7 40 -3 40 2 C40 7 34 11 22 11 L-6 11 C-24 11 -36 8 -36 2 Z" fill="#e50539" />
    <path d="M-32 5 C-22 8 -8 9 10 9 L30 9 C34 8 37 6 38 4 C30 7 10 7 -10 6 C-20 5 -28 4 -32 5 Z" fill="#ff7a93" opacity="0.55" />
    <path d="M14 -5 C22 -5 29 -2 31 2 L14 2 Z" fill="#d6f1ff" />
    <path d="M-8 6 L13 6 L3 22 L-14 22 Z" fill="#ff5c7a" />
    <circle cx="41" cy="2" r="3.2" fill="#9aa3b5" />
    <rect className="prop-spin" x="41.6" y="-12" width="3" height="28" rx="1.5" fill="#eef1f8" />
  </g>
);

/** Stand-alone plane for normal HTML layouts. */
export const PlaneIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className = '', style }) => (
  <svg viewBox="-46 -26 96 54" className={className} style={style} aria-hidden="true">
    <PlaneShape />
  </svg>
);
