import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Check } from 'lucide-react';
import { DEFAULT_PHOTO_FRAME } from '../../lib/imageUrlUtils';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function getBounds(naturalW, naturalH, cropSize, zoom) {
  if (!naturalW || !naturalH || !cropSize) {
    return { dispW: cropSize || 280, dispH: cropSize || 280, maxX: 0, maxY: 0 };
  }
  const baseScale = cropSize / Math.min(naturalW, naturalH);
  const dispW = naturalW * baseScale * zoom;
  const dispH = naturalH * baseScale * zoom;
  return {
    dispW,
    dispH,
    maxX: Math.max(0, (dispW - cropSize) / 2),
    maxY: Math.max(0, (dispH - cropSize) / 2)
  };
}

/**
 * WhatsApp/Instagram-style circular photo cropper modal.
 * Supports mouse drag, wheel/trackpad zoom, one-finger touch drag,
 * two-finger pinch-to-zoom, and keyboard accessibility.
 */
export default function PhotoCropModal({
  isOpen,
  imageSrc,
  initialFrame = DEFAULT_PHOTO_FRAME,
  onApply,
  onCancel
}) {
  const apertureRef = useRef(null);
  const stageRef = useRef(null);
  const pointersRef = useRef(new Map());
  const gestureRef = useRef(null);
  const stateRef = useRef({ zoom: 1, offsetX: 0, offsetY: 0 });
  const initializedForSrcRef = useRef('');

  const [cropSize, setCropSize] = useState(280);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [loadError, setLoadError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    stateRef.current = { zoom, offsetX: offset.x, offsetY: offset.y };
  }, [zoom, offset]);

  // Lock background page scroll cleanly while cropping modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Reset per-open state
  useEffect(() => {
    if (!isOpen) {
      initializedForSrcRef.current = '';
      pointersRef.current.clear();
      gestureRef.current = null;
      return;
    }
    setLoadError(false);
    setNaturalSize({ width: 0, height: 0 });
  }, [isOpen, imageSrc]);

  // Measure responsive circular crop aperture dynamically
  useEffect(() => {
    if (!isOpen || !apertureRef.current) return;
    const el = apertureRef.current;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setCropSize(rect.width);
    };
    updateSize();
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [isOpen]);

  // Initialize zoom & offset from initialFrame once natural image size & cropSize are ready
  useEffect(() => {
    if (!isOpen || !naturalSize.width || !cropSize) return;
    const key = `${imageSrc}|${initialFrame?.x}|${initialFrame?.y}|${initialFrame?.zoom}`;
    if (initializedForSrcRef.current === key) return;
    initializedForSrcRef.current = key;

    const initZoom = clamp(Number(initialFrame?.zoom) || 1, MIN_ZOOM, MAX_ZOOM);
    const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, initZoom);
    const ix = clamp(Number(initialFrame?.x ?? 50), 0, 100);
    const iy = clamp(Number(initialFrame?.y ?? 50), 0, 100);
    const ox = ((50 - ix) / 50) * bounds.maxX;
    const oy = ((50 - iy) / 50) * bounds.maxY;

    setZoom(initZoom);
    setOffset({ x: clamp(ox, -bounds.maxX, bounds.maxX), y: clamp(oy, -bounds.maxY, bounds.maxY) });
  }, [isOpen, imageSrc, naturalSize, cropSize, initialFrame]);

  // Re-clamp offset if cropSize changes (e.g., viewport resize or rotation)
  useEffect(() => {
    if (!naturalSize.width || !cropSize) return;
    const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, zoom);
    setOffset((prev) => ({
      x: clamp(prev.x, -bounds.maxX, bounds.maxX),
      y: clamp(prev.y, -bounds.maxY, bounds.maxY)
    }));
  }, [cropSize, zoom, naturalSize]);

  const applyZoomWithClamp = useCallback(
    (nextZoomRaw) => {
      const nextZoom = clamp(Number(nextZoomRaw), MIN_ZOOM, MAX_ZOOM);
      if (!naturalSize.width || !cropSize) {
        setZoom(nextZoom);
        return;
      }
      const prevZoom = stateRef.current.zoom || 1;
      const ratio = nextZoom / prevZoom;
      const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, nextZoom);
      setZoom(nextZoom);
      setOffset((prev) => ({
        x: clamp(prev.x * ratio, -bounds.maxX, bounds.maxX),
        y: clamp(prev.y * ratio, -bounds.maxY, bounds.maxY)
      }));
    },
    [naturalSize, cropSize]
  );

  // Wheel / trackpad zoom scoped strictly to cropping viewport
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!isOpen || !stageEl) return;

    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = -e.deltaY * 0.0022;
      applyZoomWithClamp(stateRef.current.zoom + delta);
    };

    stageEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => stageEl.removeEventListener('wheel', handleWheel);
  }, [isOpen, applyZoomWithClamp]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const beginGesture = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startX: pts[0].x,
        startY: pts[0].y,
        originX: stateRef.current.offsetX,
        originY: stateRef.current.offsetY
      };
    } else if (pts.length >= 2) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      gestureRef.current = {
        mode: 'pinch',
        startDist: dist,
        startMidX: midX,
        startMidY: midY,
        startZoom: stateRef.current.zoom,
        originX: stateRef.current.offsetX,
        originY: stateRef.current.offsetY
      };
    } else {
      gestureRef.current = null;
    }
  };

  const handlePointerDown = (e) => {
    if (!naturalSize.width) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsDragging(true);
    beginGesture();
  };

  const handlePointerMove = (e) => {
    if (!pointersRef.current.has(e.pointerId) || !gestureRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = Array.from(pointersRef.current.values());
    const g = gestureRef.current;

    if (g.mode === 'pan' && pts.length === 1) {
      const dx = pts[0].x - g.startX;
      const dy = pts[0].y - g.startY;
      const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, stateRef.current.zoom);
      setOffset({
        x: clamp(g.originX + dx, -bounds.maxX, bounds.maxX),
        y: clamp(g.originY + dy, -bounds.maxY, bounds.maxY)
      });
    } else if (g.mode === 'pinch' && pts.length >= 2) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const nextZoom = clamp(g.startZoom * (dist / g.startDist), MIN_ZOOM, MAX_ZOOM);
      const ratio = nextZoom / g.startZoom;
      const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, nextZoom);
      const dx = midX - g.startMidX;
      const dy = midY - g.startMidY;
      setZoom(nextZoom);
      setOffset({
        x: clamp(g.originX * ratio + dx, -bounds.maxX, bounds.maxX),
        y: clamp(g.originY * ratio + dy, -bounds.maxY, bounds.maxY)
      });
    }
  };

  const handlePointerEnd = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) setIsDragging(false);
    beginGesture();
  };

  const handleStageKeyDown = (e) => {
    if (!naturalSize.width) return;
    const step = e.shiftKey ? 18 : 8;
    const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, zoom);
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setOffset((p) => ({ ...p, x: clamp(p.x - step, -bounds.maxX, bounds.maxX) }));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setOffset((p) => ({ ...p, x: clamp(p.x + step, -bounds.maxX, bounds.maxX) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOffset((p) => ({ ...p, y: clamp(p.y - step, -bounds.maxY, bounds.maxY) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOffset((p) => ({ ...p, y: clamp(p.y + step, -bounds.maxY, bounds.maxY) }));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      applyZoomWithClamp(zoom + 0.15);
    } else if (e.key === '-') {
      e.preventDefault();
      applyZoomWithClamp(zoom - 0.15);
    } else if (e.key === '0') {
      e.preventDefault();
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApply = () => {
    const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, zoom);
    const xPct = bounds.maxX > 0 ? Math.round(clamp(50 - (offset.x / bounds.maxX) * 50, 0, 100)) : 50;
    const yPct = bounds.maxY > 0 ? Math.round(clamp(50 - (offset.y / bounds.maxY) * 50, 0, 100)) : 50;
    onApply({
      x: xPct,
      y: yPct,
      zoom: Number(zoom.toFixed(2)),
      fit: 'cover'
    });
  };

  const bounds = getBounds(naturalSize.width, naturalSize.height, cropSize, zoom);

  return (
    <div
      className="crop-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-crop-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="crop-modal-card">
        {/* Modal Header */}
        <div className="crop-modal-header">
          <h2 id="photo-crop-title" className="crop-modal-title">
            Adjust Profile Photo
          </h2>
          <button
            type="button"
            className="crop-modal-close"
            onClick={onCancel}
            aria-label="Close photo adjustment modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Interactive Circular Cropper Viewport */}
        <div
          ref={stageRef}
          className={`crop-stage ${isDragging ? 'is-dragging' : ''}`}
          tabIndex={0}
          role="application"
          aria-label="Drag to reposition photo, scroll or pinch to zoom, arrow keys to nudge"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleStageKeyDown}
        >
          <div ref={apertureRef} className="crop-aperture">
            {!loadError ? (
              <img
                src={imageSrc}
                alt="Adjusting profile crop"
                draggable={false}
                onLoad={(e) => {
                  const nw = e.currentTarget.naturalWidth;
                  const nh = e.currentTarget.naturalHeight;
                  if (nw > 0 && nh > 0) {
                    setNaturalSize({ width: nw, height: nh });
                  } else {
                    setLoadError(true);
                  }
                }}
                onError={() => setLoadError(true)}
                className="crop-stage-img"
                style={{
                  width: `${bounds.dispW}px`,
                  height: `${bounds.dispH}px`,
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                  opacity: naturalSize.width ? 1 : 0
                }}
              />
            ) : (
              <div className="crop-stage-error">
                Unable to load image for adjustment. Please select another valid photo.
              </div>
            )}
          </div>
          <div className="crop-circle-mask" aria-hidden="true" />
          <div className="crop-gesture-hint" aria-hidden="true">
            Drag to reposition &bull; Pinch or scroll to zoom
          </div>
        </div>

        {/* Integrated Zoom & Compact Reset Controls */}
        <div className="crop-zoom-bar">
          <button
            type="button"
            className="crop-icon-btn"
            onClick={() => applyZoomWithClamp(zoom - 0.15)}
            disabled={zoom <= MIN_ZOOM || loadError}
            aria-label="Zoom out"
          >
            <ZoomOut size={18} />
          </button>

          <input
            type="range"
            className="admin-photo-range crop-zoom-slider"
            aria-label="Zoom level"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step="0.02"
            value={zoom}
            disabled={loadError}
            onChange={(e) => applyZoomWithClamp(e.target.value)}
          />

          <button
            type="button"
            className="crop-icon-btn"
            onClick={() => applyZoomWithClamp(zoom + 0.15)}
            disabled={zoom >= MAX_ZOOM || loadError}
            aria-label="Zoom in"
          >
            <ZoomIn size={18} />
          </button>

          <button
            type="button"
            className="crop-reset-btn"
            onClick={handleReset}
            disabled={loadError}
            title="Reset position and zoom"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
        </div>

        {/* Footer Actions */}
        <div className="crop-modal-footer">
          <button
            type="button"
            className="admin-btn-secondary crop-footer-btn"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn-primary crop-footer-btn"
            onClick={handleApply}
            disabled={!naturalSize.width || loadError}
          >
            <Check size={17} />
            <span>Apply Photo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
