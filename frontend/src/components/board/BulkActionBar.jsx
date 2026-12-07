import React from 'react';
import { Trash2, X } from 'lucide-react';
import { STATUS_OPTIONS } from '../../utils/constants';

export default function BulkActionBar({
  count,
  onBulkSetStatus,
  onDeleteSelected,
  onClearSelection,
}) {
  if (!count) return null;

  return (
    <div className="bulk-action-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="bulk-count-badge">{count}</span>
        <span style={{ fontSize: 14, fontWeight: 500 }}>
          {count === 1 ? 'Item selected' : 'Items selected'}
        </span>
      </div>

      <div style={{ height: 24, width: 1, background: '#334155' }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>Set status:</span>
        {STATUS_OPTIONS.filter((s) => s.value).map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => onBulkSetStatus(s.value)}
            style={{
              backgroundColor: s.color,
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 600,
              padding: '4px 10px',
              borderRadius: 5,
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div style={{ height: 24, width: 1, background: '#334155' }} />

      <button
        type="button"
        className="toolbar-btn"
        style={{ color: '#f87171', height: 30 }}
        onClick={onDeleteSelected}
      >
        <Trash2 size={15} />
        <span>Delete</span>
      </button>

      <button
        type="button"
        className="icon-btn"
        style={{ color: '#cbd5e1' }}
        onClick={onClearSelection}
        title="Clear selection"
      >
        <X size={16} />
      </button>
    </div>
  );
}
