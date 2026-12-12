import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

export default function SortableHeader({ label, field, sortBy, sortDir, onSort, align = 'left' }) {
  const isActive = sortBy === field;
  const Icon = !isActive ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown;

  return (
    <th style={{ padding: '0.875rem 1rem', color: 'var(--admin-text-muted)', fontWeight: 500, textAlign: align }}>
      <button
        type="button"
        onClick={() => onSort(field)}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          color: isActive ? 'var(--admin-text-strong)' : 'var(--admin-text-muted)',
          fontWeight: isActive ? 700 : 500,
          fontSize: 'inherit',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.35rem'
        }}
        aria-label={`Sort by ${label} (${isActive && sortDir === 'asc' ? 'descending' : 'ascending'})`}
      >
        <span>{label}</span>
        <Icon size={13} style={{ opacity: isActive ? 1 : 0.45 }} />
      </button>
    </th>
  );
}
