import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';

/**
 * Global Motion Design Tokens
 */
export const MOTION_CONFIG = {
  durations: {
    press: 140,
    icon: 200,
    hover: 200,
    tab: 240,
    page: 240,
    expand: 260,
    sort: 280,
    counter: 520
  },
  easing: {
    out: 'cubic-bezier(0.22, 1, 0.36, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)'
  },
  magnetic: {
    maxOffset: 5
  }
};

/**
 * Detects whether reduced motion is currently preferred.
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Detects whether the device supports fine hover pointer interactions.
 */
export function supportsFineHover() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    window.innerWidth >= 768 &&
    !prefersReducedMotion()
  );
}

/**
 * Reactive hook for prefers-reduced-motion.
 */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Interaction 01 — Keyboard activation visual feedback helper
 * Adds .is-key-pressed while Space/Enter is held on buttons/links so keyboard
 * activation gets the exact same tactile 0.97 press feedback as pointer clicks.
 */
export function useKeyboardPressFeedback() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let activeEl = null;

    const clearPressed = () => {
      if (activeEl) {
        activeEl.classList.remove('is-key-pressed');
        activeEl = null;
      }
    };

    const handleKeyDown = (e) => {
      if (e.repeat) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      const interactive = target.closest(
        'button, .btn, [role="button"], .nav-cta-btn, .filter-tab, .admin-btn-primary, .admin-btn-secondary'
      );
      if (!interactive || interactive.disabled) return;
      if (e.key === 'Enter' && interactive.tagName === 'TEXTAREA') return;
      clearPressed();
      activeEl = interactive;
      activeEl.classList.add('is-key-pressed');
    };

    const handleKeyUp = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        clearPressed();
      }
    };

    document.addEventListener('keydown', handleKeyDown, { passive: true });
    document.addEventListener('keyup', handleKeyUp, { passive: true });
    window.addEventListener('blur', clearPressed, { passive: true });

    return () => {
      clearPressed();
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearPressed);
    };
  }, []);
}

/**
 * Interaction 03 — Interruptible Animated Number Counter Hook
 * Starts from the currently rendered value, supports increasing, decreasing,
 * zero, negatives, and decimals without React re-renders per frame if desired,
 * or smooth state updates cleanly cancelled on unmount.
 */
export function useAnimatedNumber(targetValue, { duration = MOTION_CONFIG.durations.counter } = {}) {
  const numericTarget = Number.isFinite(Number(targetValue)) ? Number(targetValue) : 0;
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(numericTarget);
  const currentRef = useRef(numericTarget);
  const rafRef = useRef(null);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const startValue = currentRef.current;
    if (reduced || startValue === numericTarget || duration <= 0) {
      currentRef.current = numericTarget;
      setDisplayValue(numericTarget);
      return;
    }

    const startTime = performance.now();
    const diff = numericTarget - startValue;
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const nextVal = startValue + diff * easeOutCubic(progress);
      currentRef.current = nextVal;
      setDisplayValue(nextVal);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentRef.current = numericTarget;
        setDisplayValue(numericTarget);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [numericTarget, duration, reduced]);

  return displayValue;
}

/**
 * Interaction 05 — Subtle Magnetic Button Hook (3-6px max, desktop fine-pointer only)
 * Uses rAF + CSS custom properties directly on the DOM element (zero React re-renders).
 */
export function useMagnetic(ref, { maxOffset = MOTION_CONFIG.magnetic.maxOffset, disabled = false } = {}) {
  useEffect(() => {
    const el = ref?.current;
    if (!el || disabled) return;

    let rafId = null;
    let enabled = supportsFineHover();

    const updateCapability = () => {
      enabled = supportsFineHover();
      if (!enabled) {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
      }
    };

    const handlePointerMove = (e) => {
      if (!enabled || e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const clampedX = Math.max(-1, Math.min(1, relX)) * maxOffset;
      const clampedY = Math.max(-1, Math.min(1, relY)) * maxOffset;

      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        el.style.setProperty('--mag-x', `${clampedX.toFixed(2)}px`);
        el.style.setProperty('--mag-y', `${clampedY.toFixed(2)}px`);
        rafId = null;
      });
    };

    const reset = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      el.style.setProperty('--mag-x', '0px');
      el.style.setProperty('--mag-y', '0px');
    };

    el.classList.add('motion-magnetic');
    el.addEventListener('pointermove', handlePointerMove, { passive: true });
    el.addEventListener('pointerleave', reset, { passive: true });
    el.addEventListener('blur', reset, { passive: true });
    window.addEventListener('resize', updateCapability, { passive: true });

    return () => {
      reset();
      el.classList.remove('motion-magnetic');
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerleave', reset);
      el.removeEventListener('blur', reset);
      window.removeEventListener('resize', updateCapability);
    };
  }, [ref, maxOffset, disabled]);
}

/**
 * Interaction 06 — Delegated / Container Mouse Spotlight Hook
 * Tracks cursor position over matching interactive cards using CSS custom properties
 * and rAF so zero React state updates occur on pointer movement.
 */
export function useSpotlightDelegation(containerRef, cardSelector, { dark = false } = {}) {
  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    let rafId = null;
    let activeCard = null;
    let enabled = supportsFineHover();

    const updateCapability = () => {
      enabled = supportsFineHover();
      if (!enabled && activeCard) {
        activeCard.style.setProperty('--spot-opacity', '0');
        activeCard = null;
      }
    };

    const handlePointerMove = (e) => {
      if (!enabled || e.pointerType === 'touch') return;
      const card = e.target?.closest?.(cardSelector);
      if (!card || !container.contains(card)) {
        if (activeCard) {
          activeCard.style.setProperty('--spot-opacity', '0');
          activeCard = null;
        }
        return;
      }

      if (activeCard && activeCard !== card) {
        activeCard.style.setProperty('--spot-opacity', '0');
      }
      activeCard = card;

      if (!card.classList.contains('motion-spotlight')) {
        card.classList.add('motion-spotlight');
        if (dark) card.classList.add('motion-spotlight-dark');
      }

      const clientX = e.clientX;
      const clientY = e.clientY;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        card.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
        card.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
        card.style.setProperty('--spot-opacity', '1');
        rafId = null;
      });
    };

    const handlePointerLeave = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (activeCard) {
        activeCard.style.setProperty('--spot-opacity', '0');
        activeCard = null;
      }
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    window.addEventListener('resize', updateCapability, { passive: true });

    return () => {
      handlePointerLeave();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', updateCapability);
    };
  }, [containerRef, cardSelector, dark]);
}

/**
 * Interaction 02 — Fluid Animated Tab Indicator Hook
 * Measures active tab relative to tablist container and recalculates on resize/scroll.
 */
export function useTabIndicator(listRef, activeKey, { mode = 'pill' } = {}) {
  const [indicatorState, setIndicatorState] = useState({
    style: { opacity: 0, transform: 'translate3d(0,0,0)', width: 0, height: 0 },
    ready: false
  });
  const rafRef = useRef(null);
  const readyRafRef = useRef(null);
  const hasPositionedRef = useRef(false);

  const recalculate = useCallback(() => {
    const listEl = listRef?.current;
    if (!listEl) return;

    const activeEl = listEl.querySelector('[data-tab-active="true"], .active, [aria-selected="true"]');
    if (!activeEl) {
      setIndicatorState((prev) =>
        prev.style.opacity === 0 ? prev : { ...prev, style: { ...prev.style, opacity: 0 } }
      );
      return;
    }

    const listRect = listEl.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    const left = activeRect.left - listRect.left + listEl.scrollLeft - listEl.clientLeft;
    const top = activeRect.top - listRect.top + listEl.scrollTop - listEl.clientTop;
    const width = activeRect.width;
    const height = activeRect.height;

    if (width <= 0 || height <= 0) return;

    const nextStyle =
      mode === 'underline'
        ? {
            opacity: 1,
            width: `${Math.round(width)}px`,
            height: '2px',
            transform: `translate3d(${Math.round(left)}px, ${Math.round(top + height - 2)}px, 0)`
          }
        : {
            opacity: 1,
            width: `${Math.round(width)}px`,
            height: `${Math.round(height)}px`,
            transform: `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`
          };

    if (!hasPositionedRef.current) {
      hasPositionedRef.current = true;
      setIndicatorState({ style: nextStyle, ready: false });
      if (readyRafRef.current !== null) cancelAnimationFrame(readyRafRef.current);
      readyRafRef.current = requestAnimationFrame(() => {
        readyRafRef.current = requestAnimationFrame(() => {
          setIndicatorState((prev) => ({ ...prev, ready: true }));
          readyRafRef.current = null;
        });
      });
    } else {
      setIndicatorState((prev) => ({ ...prev, style: nextStyle }));
    }
  }, [listRef, mode]);

  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      recalculate();
      rafRef.current = null;
    });

    const listEl = listRef?.current;
    if (!listEl) return;

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => recalculate());
      ro.observe(listEl);
      const activeEl = listEl.querySelector('[data-tab-active="true"], .active, [aria-selected="true"]');
      if (activeEl) ro.observe(activeEl);
    }

    window.addEventListener('resize', recalculate, { passive: true });
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (readyRafRef.current !== null) cancelAnimationFrame(readyRafRef.current);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', recalculate);
    };
  }, [listRef, activeKey, recalculate]);

  return indicatorState;
}

/**
 * Interaction 10 & 12 — Interruptible FLIP List Reordering Hook
 * Tracks bounding rects by stable unique `data-flip-id` across renders
 * and animates delta smoothly using Web Animations API.
 */
export function useFlipList(containerRef, itemKeys, { duration = MOTION_CONFIG.durations.sort, maxItems = 60 } = {}) {
  const prevRectsRef = useRef(new Map());
  const activeAnimsRef = useRef(new Map());

  // Snapshot before DOM commit is approximated by capturing previous rects after each render,
  // and animating from previous rects to current rects inside useEffect/useLayoutEffect.
  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    const nodes = Array.from(container.querySelectorAll('[data-flip-id]'));
    const nextRects = new Map();

    nodes.forEach((node) => {
      const id = node.getAttribute('data-flip-id');
      if (id) nextRects.set(id, node.getBoundingClientRect());
    });

    if (!prefersReducedMotion() && nodes.length <= maxItems && prevRectsRef.current.size > 0) {
      nodes.forEach((node) => {
        const id = node.getAttribute('data-flip-id');
        if (!id) return;
        const oldRect = prevRectsRef.current.get(id);
        const newRect = nextRects.get(id);
        if (!oldRect || !newRect) return;

        const dx = oldRect.left - newRect.left;
        const dy = oldRect.top - newRect.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

        const prevAnim = activeAnimsRef.current.get(id);
        if (prevAnim) {
          prevAnim.cancel();
        }

        if (typeof node.animate === 'function') {
          const anim = node.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: 'translate3d(0, 0, 0)' }
            ],
            {
              duration,
              easing: MOTION_CONFIG.easing.out,
              fill: 'none'
            }
          );
          activeAnimsRef.current.set(id, anim);
          anim.onfinish = () => {
            if (activeAnimsRef.current.get(id) === anim) {
              activeAnimsRef.current.delete(id);
            }
          };
          anim.oncancel = () => {
            if (activeAnimsRef.current.get(id) === anim) {
              activeAnimsRef.current.delete(id);
            }
          };
        }
      });
    }

    prevRectsRef.current = nextRects;
  }, [containerRef, itemKeys, duration, maxItems]);

  useEffect(() => {
    const anims = activeAnimsRef.current;
    return () => {
      anims.forEach((anim) => {
        try {
          anim.cancel();
        } catch {
          // ignore
        }
      });
      anims.clear();
    };
  }, []);
}

/**
 * Simple, smooth, zero-jank main-page scroll reveal.
 * Runs only on elements currently below the fold so visible/hash-targeted
 * sections never flash blank, and removes reveal classes once settled so card
 * hover transitions stay conflict-free.
 */
export function useScrollReveal(containerRef, activeKey = '') {
  useLayoutEffect(() => {
    const container = containerRef?.current;
    if (!container || prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
      return;
    }

    const targets = Array.from(
      container.querySelectorAll(
        'section:not(#hero) .section-header, ' +
          '.about-card, .industries-strip, ' +
          '.feature-card, ' +
          '.process-step-card, .process-works-banner, ' +
          '.trust-card, .pull-quote-wrapper, ' +
          '.cta-banner-card, ' +
          '.contact-info-col, .contact-form-wrapper'
      )
    );

    if (targets.length === 0) return;

    const cleanupTimers = new Set();
    const pendingNodes = [];
    const perSectionCount = new Map();
    const foldThreshold = window.innerHeight * 0.94;

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Keep everything currently in or above the viewport immediately visible
      if (rect.top < foldThreshold) {
        el.classList.remove('motion-scroll-item', 'is-waiting');
        el.style.removeProperty('--reveal-delay');
        return;
      }

      const sectionEl = el.closest('section') || container;
      const idxInSection = perSectionCount.get(sectionEl) || 0;
      perSectionCount.set(sectionEl, idxInSection + 1);
      const delayMs = el.classList.contains('section-header')
        ? 0
        : Math.min(idxInSection, 4) * 45;

      el.style.setProperty('--reveal-delay', `${delayMs}ms`);
      el.classList.add('motion-scroll-item', 'is-waiting');
      pendingNodes.push({ el, delayMs });
    });

    if (pendingNodes.length === 0) return;

    let revealRaf = null;
    const queuedReveals = new Set();

    const flushReveals = () => {
      revealRaf = null;
      queuedReveals.forEach((el) => {
        const isPassed = el.getBoundingClientRect().top < 0;
        if (isPassed) {
          el.style.setProperty('--reveal-delay', '0ms');
        }
        el.classList.remove('is-waiting');
        const delayMs = parseInt(el.style.getPropertyValue('--reveal-delay') || '0', 10) || 0;
        const timer = setTimeout(() => {
          cleanupTimers.delete(timer);
          el.classList.remove('motion-scroll-item', 'is-waiting');
          el.style.removeProperty('--reveal-delay');
        }, 440 + delayMs);
        cleanupTimers.add(timer);
      });
      queuedReveals.clear();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        let added = false;
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.92) {
            observer.unobserve(entry.target);
            queuedReveals.add(entry.target);
            added = true;
          }
        });
        if (added && revealRaf === null) {
          revealRaf = requestAnimationFrame(flushReveals);
        }
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -32px 0px'
      }
    );

    pendingNodes.forEach(({ el }) => observer.observe(el));

    return () => {
      observer.disconnect();
      if (revealRaf !== null) cancelAnimationFrame(revealRaf);
      cleanupTimers.forEach((timer) => clearTimeout(timer));
      cleanupTimers.clear();
      pendingNodes.forEach(({ el }) => {
        el.classList.remove('motion-scroll-item', 'is-waiting');
        el.style.removeProperty('--reveal-delay');
      });
    };
  }, [containerRef, activeKey]);
}
