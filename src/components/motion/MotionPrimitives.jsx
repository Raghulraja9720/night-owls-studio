import React, { useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useAnimatedNumber, useMagnetic, useTabIndicator } from '../../lib/motion';

/**
 * Interaction 03 — Intelligent Number Counter
 */
export function AnimatedNumber({
  value,
  duration = 520,
  decimals = 0,
  padStart = 0,
  prefix = '',
  suffix = '',
  separator = false,
  className = ''
}) {
  const animated = useAnimatedNumber(value, { duration });
  const rounded = decimals > 0 ? Number(animated.toFixed(decimals)) : Math.round(animated);

  let formatted = decimals > 0 ? rounded.toFixed(decimals) : String(rounded);
  if (separator && decimals === 0) {
    formatted = Number(rounded).toLocaleString();
  }
  if (padStart > 0 && rounded >= 0) {
    formatted = formatted.padStart(padStart, '0');
  }

  return (
    <span className={`motion-counter ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Interaction 02 — Shared Animated Tab Indicator Element
 */
export function TabIndicator({
  listRef,
  activeKey,
  mode = 'pill',
  variantClass = 'motion-tab-indicator-pill'
}) {
  const { style, ready } = useTabIndicator(listRef, activeKey, { mode });
  return (
    <span
      className={`motion-tab-indicator ${variantClass} ${ready ? 'is-ready' : ''}`}
      style={style}
      aria-hidden="true"
    />
  );
}

/**
 * Interaction 04 — Seamless Collapsible Section
 */
export function CollapsibleSection({ isOpen, children, className = '', id }) {
  return (
    <div
      id={id}
      className={`motion-collapsible ${isOpen ? 'is-open' : ''} ${className}`}
      aria-hidden={!isOpen}
    >
      <div className="motion-collapsible-inner">{children}</div>
    </div>
  );
}

/**
 * Interaction 05 — Subtle Magnetic Wrapper for Selected Primary CTAs
 * Renders the exact child element/props without altering layout or click handling.
 */
export function MagneticWrap({ as: Component = 'a', maxOffset = 5, className = '', children, ...props }) {
  const ref = useRef(null);
  useMagnetic(ref, { maxOffset });
  return (
    <Component ref={ref} className={className} {...props}>
      {children}
    </Component>
  );
}

/**
 * Interaction 07 — Smooth Icon State Morphing
 */
export function MorphIcon({ active, activeIcon, inactiveIcon, className = '' }) {
  return (
    <span className={`motion-morph-icon ${className}`} aria-hidden="true">
      <span className={`motion-morph-layer ${!active ? 'is-active' : 'is-inactive'}`}>
        {inactiveIcon}
      </span>
      <span className={`motion-morph-layer ${active ? 'is-active' : 'is-inactive'}`}>
        {activeIcon}
      </span>
    </span>
  );
}

/**
 * Interaction 08 — Intelligent Expanding Icon Button
 */
export function ExpandingButton({
  as: Component = 'button',
  icon,
  label,
  className = '',
  style,
  ...props
}) {
  return (
    <Component
      className={`motion-expanding-btn ${className}`}
      aria-label={props['aria-label'] || label}
      title={props.title || label}
      style={style}
      {...props}
    >
      {icon}
      <span className="motion-expanding-label" aria-hidden="true">
        {label}
      </span>
    </Component>
  );
}

/**
 * Interaction 13 — Accessible Undo Toast
 */
export function UndoToast({ message, onUndo, onDismiss }) {
  if (!message) return null;
  return (
    <div className="motion-undo-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
        {onUndo && (
          <button type="button" className="motion-undo-btn" onClick={onUndo}>
            <RotateCcw size={13} />
            <span>Undo</span>
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#A3A3A3',
              cursor: 'pointer',
              padding: '0.25rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
