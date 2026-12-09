import React, { useRef, useState, useEffect } from 'react';

/**
 * 3D Metallic Wheel and Anchor Logo Showcase
 * Preserves the exact official wheel & anchor emblem while adding brushed-silver 3D depth,
 * specular light reflections, and smooth cursor-responsive tilt on supported desktop devices.
 */
export default function MetallicLogo3D() {
  const wrapRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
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
    window.addEventListener('resize', updateCapability);

    return () => {
      finePointer.removeEventListener('change', updateCapability);
      reducedMotion.removeEventListener('change', updateCapability);
      window.removeEventListener('resize', updateCapability);
    };
  }, []);

  const handleMouseMove = (e) => {
    if (!canHoverTilt || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 18;
    const rx = (0.5 - py) * 18;
    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true
    });
  };

  const handleMouseLeave = () => {
    if (!canHoverTilt) return;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  };

  return (
    <div
      ref={wrapRef}
      className={`metallic-3d-stage ${tilt.active ? 'is-tilting' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="metallic-3d-medallion"
        style={
          canHoverTilt
            ? {
                transform: `perspective(650px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.03 : 1})`,
                '--glare-x': `${tilt.gx}%`,
                '--glare-y': `${tilt.gy}%`
              }
            : undefined
        }
      >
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
