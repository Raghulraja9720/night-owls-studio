import React, { useRef, useState, useEffect } from 'react';

/**
 * 3D Metallic Wheel and Anchor Logo Showcase
 * Preserves the exact official wheel & anchor emblem while adding brushed-silver 3D depth,
 * specular light reflections, and smooth cursor-responsive tilt on supported desktop devices.
 * Uses rAF + CSS custom properties directly on DOM nodes for 60 FPS zero-re-render tracking.
 */
export default function MetallicLogo3D() {
  const wrapRef = useRef(null);
  const medallionRef = useRef(null);
  const rafRef = useRef(null);
  const [isTilting, setIsTilting] = useState(false);
  const [canHoverTilt, setCanHoverTilt] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateCapability = () => {
      setCanHoverTilt(finePointer.matches && !reducedMotion.matches && window.innerWidth >= 768);
    };

    updateCapability();
    finePointer.addEventListener('change', updateCapability);
    reducedMotion.addEventListener('change', updateCapability);
    window.addEventListener('resize', updateCapability, { passive: true });

    return () => {
      finePointer.removeEventListener('change', updateCapability);
      reducedMotion.removeEventListener('change', updateCapability);
      window.removeEventListener('resize', updateCapability);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = (e) => {
    if (!canHoverTilt || e.pointerType === 'touch' || !wrapRef.current || !medallionRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!wrapRef.current || !medallionRef.current) return;
      const rect = wrapRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const ry = (px - 0.5) * 18;
      const rx = (0.5 - py) * 18;
      medallionRef.current.style.transform = `perspective(650px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.03)`;
      medallionRef.current.style.setProperty('--glare-x', `${Math.round(px * 100)}%`);
      medallionRef.current.style.setProperty('--glare-y', `${Math.round(py * 100)}%`);
      rafRef.current = null;
    });
    if (!isTilting) setIsTilting(true);
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (medallionRef.current) {
      medallionRef.current.style.transform = '';
      medallionRef.current.style.setProperty('--glare-x', '50%');
      medallionRef.current.style.setProperty('--glare-y', '35%');
    }
    setIsTilting(false);
  };

  return (
    <div
      ref={wrapRef}
      className={`metallic-3d-stage ${isTilting ? 'is-tilting' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={medallionRef} className="metallic-3d-medallion">
        <div className="metallic-3d-bezel" />
        <div className="metallic-3d-sheen" />
        <div className="metallic-3d-emblem-layer">
          <picture style={{ display: 'contents' }}>
            <source
              type="image/webp"
              srcSet="/assets/logo/syvorah-logo-112.webp 1x, /assets/logo/syvorah-logo-224.webp 2x, /assets/logo/syvorah-logo-336.webp 3x"
            />
            <img
              src="/assets/logo/syvorah-logo.png"
              alt="The Syvorah Ventures Wheel and Anchor Emblem"
              className="hero-syvorah-emblem"
              width="112"
              height="112"
              loading="eager"
              fetchPriority="high"
              decoding="sync"
            />
          </picture>
        </div>
      </div>
    </div>
  );
}
