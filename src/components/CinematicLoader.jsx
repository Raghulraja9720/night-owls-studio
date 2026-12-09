import React, { useEffect, useState, useRef } from 'react';

/**
 * Cinematic Loading Page for The Syvorah Ventures
 * Sequence:
 * 1. Smooth #A3A3A3 silver-gradient background
 * 2. Outer ship wheel reveal + smooth rotation
 * 3. Inner anchor & rope reveal (kept stationary while wheel rotates)
 * 4. Wheel and anchor converge into the exact original emblem
 * 5. Reveal "THE" above the brand name
 * 6. Staggered reveal of S -> Y -> V -> [O Emblem] -> R -> A -> H
 * 7. Reveal "VENTURES" below the brand name
 * 8. Thin premium black/charcoal loading progress bar
 * 9. Smooth scale/translate transition of centered emblem toward navbar logo position
 * Includes safe fallback timeout, reduced-motion support, and skip on internal navigation.
 */
export default function CinematicLoader({ onComplete }) {
  const [phase, setPhase] = useState('enter'); // 'enter' | 'fly' | 'done'
  const [flyTransform, setFlyTransform] = useState(null);
  const emblemRef = useRef(null);
  const completedRef = useRef(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      sessionStorage.setItem('syvorah_intro_seen', '1');
    } catch {
      // ignore storage errors
    }
    setPhase('done');
    if (onComplete) onComplete();
  };

  const triggerExitToNavbar = () => {
    if (completedRef.current || phase === 'fly' || phase === 'done') return;

    const candidateSelectors = [
      '#navbar .logo-image-wrap',
      '.admin-login-logo-wrap',
      '.admin-topbar-mobile-brand .admin-logo-circle',
      '.admin-sidebar .admin-logo-circle'
    ];
    const navLogo = candidateSelectors
      .map((sel) => document.querySelector(sel))
      .find((el) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.left >= 0;
      });
    const loaderEmblem = emblemRef.current;

    if (navLogo && loaderEmblem) {
      const targetRect = navLogo.getBoundingClientRect();
      const sourceRect = loaderEmblem.getBoundingClientRect();

      if (targetRect.width > 0 && sourceRect.width > 0) {
        const targetCx = targetRect.left + targetRect.width / 2;
        const targetCy = targetRect.top + targetRect.height / 2;
        const sourceCx = sourceRect.left + sourceRect.width / 2;
        const sourceCy = sourceRect.top + sourceRect.height / 2;
        const dx = targetCx - sourceCx;
        const dy = targetCy - sourceCy;
        const scale = targetRect.width / sourceRect.width;

        setFlyTransform(`translate3d(${dx}px, ${dy}px, 0) scale(${scale})`);
      }
    }

    setPhase('fly');
    setTimeout(finishIntro, 380);
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
      finishIntro();
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const quickTimer = setTimeout(finishIntro, 320);
      return () => clearTimeout(quickTimer);
    }

    const isMobileViewport = window.innerWidth <= 768;
    const flyDelay = isMobileViewport ? 1300 : 1750;
    const safetyDelay = isMobileViewport ? 2150 : 2650;

    const flyTimer = setTimeout(triggerExitToNavbar, flyDelay);
    // Hard safety fallback so website is never trapped behind loader
    const safetyTimer = setTimeout(finishIntro, safetyDelay);

    return () => {
      clearTimeout(flyTimer);
      clearTimeout(safetyTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      className={`cinematic-loader ${phase === 'fly' ? 'is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading The Syvorah Ventures"
    >
      <div className="cinematic-loader-ambient" aria-hidden="true" />

      <div className="cinematic-loader-stage">
        {/* Top Word: THE */}
        <div className="loader-word-the" aria-hidden="true">
          <span>T</span>
          <span>H</span>
          <span>E</span>
        </div>

        {/* Center Brand Row: S Y V [Wheel+Anchor Emblem] R A H */}
        <div className="loader-brand-row">
          <span className="loader-letter loader-l1" aria-hidden="true">S</span>
          <span className="loader-letter loader-l2" aria-hidden="true">Y</span>
          <span className="loader-letter loader-l3" aria-hidden="true">V</span>

          {/* Animated Wheel & Anchor Emblem (acts as O and flies to Navbar logo) */}
          <div
            ref={emblemRef}
            className={`loader-emblem-core ${phase === 'fly' ? 'is-flying' : ''}`}
            style={phase === 'fly' && flyTransform ? { transform: flyTransform } : undefined}
          >
            {/* Outer Ship Wheel (rotates while anchor stays stationary) */}
            <img
              src="/assets/logo/syvorah-wheel-layer.webp"
              alt=""
              className="loader-layer-wheel"
              width="120"
              height="120"
              decoding="sync"
              loading="eager"
            />
            {/* Inner Stationary Anchor & Rope */}
            <img
              src="/assets/logo/syvorah-anchor-layer.webp"
              alt=""
              className="loader-layer-anchor"
              width="120"
              height="120"
              decoding="sync"
              loading="eager"
            />
            {/* Exact Official Unified Emblem crossfaded upon wheel alignment */}
            <img
              src="/assets/logo/syvorah-logo-224.webp"
              alt="The Syvorah Ventures Emblem"
              className="loader-layer-unified"
              width="120"
              height="120"
              decoding="sync"
              loading="eager"
            />
          </div>

          <span className="loader-letter loader-l5" aria-hidden="true">R</span>
          <span className="loader-letter loader-l6" aria-hidden="true">A</span>
          <span className="loader-letter loader-l7" aria-hidden="true">H</span>
        </div>

        {/* Bottom Word: VENTURES */}
        <div className="loader-word-ventures" aria-hidden="true">
          <span>V</span>
          <span>E</span>
          <span>N</span>
          <span>T</span>
          <span>U</span>
          <span>R</span>
          <span>E</span>
          <span>S</span>
        </div>

        {/* Screen-reader brand announcement */}
        <span className="sr-only">The Syvorah Ventures</span>

        {/* Thin Premium Charcoal/Black Loading Progress Bar */}
        <div className="loader-progress-track" aria-hidden="true">
          <div className="loader-progress-fill" />
        </div>
      </div>
    </div>
  );
}
