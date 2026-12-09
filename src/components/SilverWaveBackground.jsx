import React from 'react';

/**
 * Animated Silver Wave Background
 * Layered metallic silver curves with slow desktop movement and lightweight static rendering on mobile.
 */
export default function SilverWaveBackground({ variant = 'hero' }) {
  return (
    <div className={`silver-wave-bg silver-wave-${variant}`} aria-hidden="true">
      <div className="silver-wave-ambient" />

      <svg
        className="silver-wave-svg silver-wave-layer-1"
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`sw-grad-1-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#D9D9DB" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#C0C0C0" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <path
          d="M0,190 C280,100 540,320 880,220 C1140,145 1300,195 1440,150 L1440,520 L0,520 Z"
          fill={`url(#sw-grad-1-${variant})`}
        />
      </svg>

      <svg
        className="silver-wave-svg silver-wave-layer-2"
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`sw-grad-2-${variant}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E5E5E5" stopOpacity="0.7" />
            <stop offset="55%" stopColor="#C0C0C0" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#A3A3A3" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <path
          d="M0,290 C340,380 680,170 1040,280 C1230,338 1350,280 1440,250 L1440,520 L0,520 Z"
          fill={`url(#sw-grad-2-${variant})`}
        />
      </svg>

      <svg
        className="silver-wave-svg silver-wave-layer-3"
        viewBox="0 0 1440 520"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`sw-grad-3-${variant}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EDEDED" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#D9D9DB" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
          </linearGradient>
        </defs>
        <path
          d="M0,380 C420,300 840,460 1200,340 C1320,300 1390,320 1440,345 L1440,520 L0,520 Z"
          fill={`url(#sw-grad-3-${variant})`}
        />
      </svg>
    </div>
  );
}
