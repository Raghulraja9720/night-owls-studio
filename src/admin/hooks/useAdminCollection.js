import { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

/**
 * Reusable Admin collection controller for:
 * - Multi-column sorting (ascending/descending)
 * - Natural drag-and-drop + keyboard display_order reordering with rollback on error
 * - Backend-truthful animated row deletion (exit animation only after API confirmation)
 */
export function useAdminCollection({ tableName, items, setItems, defaultSort = 'display_order' }) {
  const [sortBy, setSortBy] = useState(defaultSort);
  const [sortDir, setSortDir] = useState('asc');
  const [draggedId, setDraggedId] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);
  const [reordering, setReordering] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [exitingId, setExitingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const exitTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  const toggleSort = useCallback((field) => {
    setSortBy((prevField) => {
      if (prevField === field) {
        setSortDir((prevDir) => (prevDir === 'asc' ? 'desc' : 'asc'));
        return prevField;
      }
      setSortDir('asc');
      return field;
    });
  }, []);

  const getSortedItems = useCallback(
    (list) => {
      const copy = [...list];
      copy.sort((a, b) => {
        const valA = a?.[sortBy];
        const valB = b?.[sortBy];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortDir === 'asc' ? valA - valB : valB - valA;
        }
        if (typeof valA === 'boolean' && typeof valB === 'boolean') {
          const numA = valA ? 1 : 0;
          const numB = valB ? 1 : 0;
          return sortDir === 'asc' ? numA - numB : numB - numA;
        }
        const strA = String(valA ?? '').toLowerCase();
        const strB = String(valB ?? '').toLowerCase();
        return sortDir === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
      });
      return copy;
    },
    [sortBy, sortDir]
  );

  const persistOrder = useCallback(
    async (nextOrdered, previousItems) => {
      if (!tableName) return;
      setReordering(true);
      setActionError('');
      try {
        const updates = nextOrdered.map((item, idx) =>
          supabase.from(tableName).update({ display_order: idx + 1 }).eq('id', item.id)
        );
        const results = await Promise.all(updates);
        const failed = results.find((r) => r.error);
        if (failed) throw failed.error;
      } catch (err) {
        console.error(`Error persisting order for ${tableName}:`, err);
        if (previousItems) setItems(previousItems);
        setActionError('Could not save new ordering. Restored previous order.');
      } finally {
        setReordering(false);
      }
    },
    [tableName, setItems]
  );

  const reorderByIds = useCallback(
    (sourceId, targetId) => {
      if (!sourceId || !targetId || sourceId === targetId) return;
      const previous = items;
      const ordered = [...items].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
      const fromIdx = ordered.findIndex((i) => i.id === sourceId);
      const toIdx = ordered.findIndex((i) => i.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;

      const [moved] = ordered.splice(fromIdx, 1);
      ordered.splice(toIdx, 0, moved);
      const updated = ordered.map((item, idx) => ({ ...item, display_order: idx + 1 }));

      setItems(updated);
      persistOrder(updated, previous);
    },
    [items, setItems, persistOrder]
  );

  const moveItemByStep = useCallback(
    (id, delta) => {
      const ordered = [...items].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
      const idx = ordered.findIndex((i) => i.id === id);
      const targetIdx = idx + delta;
      if (idx === -1 || targetIdx < 0 || targetIdx >= ordered.length) return;
      reorderByIds(id, ordered[targetIdx].id);
    },
    [items, reorderByIds]
  );

  const handleDragStart = (e, id) => {
    setDraggedId(id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));
    }
  };

  const handleDragOver = (e, id) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    if (id !== dropTargetId) setDropTargetId(id);
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer?.getData('text/plain');
    setDraggedId(null);
    setDropTargetId(null);
    if (sourceId && targetId && sourceId !== targetId) {
      reorderByIds(sourceId, targetId);
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropTargetId(null);
  };

  const confirmAndDelete = useCallback(
    async ({ id, confirmMessage, performDelete, onAfterRemove, normalizeOrderAfterDelete = false }) => {
      if (deletingId || exitingId) return;
      if (confirmMessage && !window.confirm(confirmMessage)) return;

      setActionError('');
      setDeletingId(id);
      try {
        await performDelete();
        setDeletingId(null);
        setExitingId(id);
        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
        exitTimerRef.current = setTimeout(() => {
          let nextNormalized = null;
          setItems((prev) => {
            const remaining = prev.filter((item) => item.id !== id);
            if (!normalizeOrderAfterDelete) return remaining;
            const sorted = [...remaining].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
            nextNormalized = sorted.map((item, idx) => ({ ...item, display_order: idx + 1 }));
            return nextNormalized;
          });
          if (normalizeOrderAfterDelete && nextNormalized && tableName) {
            Promise.all(
              nextNormalized.map((item) =>
                supabase.from(tableName).update({ display_order: item.display_order }).eq('id', item.id)
              )
            ).catch((err) => console.error(`Error normalizing order after delete for ${tableName}:`, err));
          }
          setExitingId(null);
          if (onAfterRemove) onAfterRemove();
        }, 220);
      } catch (err) {
        console.error('Delete failed:', err);
        setDeletingId(null);
        setActionError(err?.message || 'Delete failed. Item was preserved.');
      }
    },
    [deletingId, exitingId, setItems, tableName]
  );

  return {
    sortBy,
    sortDir,
    toggleSort,
    getSortedItems,
    draggedId,
    dropTargetId,
    reordering,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    moveItemByStep,
    deletingId,
    exitingId,
    actionError,
    setActionError,
    confirmAndDelete
  };
}
