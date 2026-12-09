import React, { useState, useEffect, useRef } from 'react';
import { Type, Hash, Tag, Calendar, User, Flag } from 'lucide-react';

const COLUMN_TYPES = [
  { type: 'text', label: 'Text', icon: Type, defaultTitle: 'Text' },
  { type: 'numbers', label: 'Numbers', icon: Hash, defaultTitle: 'Numbers' },
  { type: 'status', label: 'Status', icon: Tag, defaultTitle: 'Status' },
  { type: 'priority', label: 'Priority', icon: Flag, defaultTitle: 'Priority' },
  { type: 'date', label: 'Date', icon: Calendar, defaultTitle: 'Date' },
  { type: 'person', label: 'People', icon: User, defaultTitle: 'People' },
];

export default function AddColumnPopover({ anchorRect, onAddColumn, onClose }) {
  const [selectedType, setSelectedType] = useState('text');
  const [title, setTitle] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const onMouseDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onMouseDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onMouseDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [onClose]);

  const top = Math.min((anchorRect?.bottom || 200) + 4, window.innerHeight - 310);
  const left = Math.min(
    Math.max((anchorRect?.left || 200) - 180, 12),
    window.innerWidth - 250
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const chosen = COLUMN_TYPES.find((c) => c.type === selectedType);
    onAddColumn({
      title: title.trim() || chosen?.defaultTitle || 'Column',
      type: selectedType,
    });
    onClose();
  };

  return (
    <div
      ref={ref}
      className="popover-card"
      style={{ top, left, width: 236, padding: 12 }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
        Add column
      </div>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          className="form-input"
          style={{ height: 32, marginBottom: 10, fontSize: 13 }}
          placeholder="Column name..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            marginBottom: 10,
          }}
        >
          {COLUMN_TYPES.map((col) => {
            const Icon = col.icon;
            const active = selectedType === col.type;
            return (
              <button
                key={col.type}
                type="button"
                className="dropdown-item"
                style={{
                  border: active ? '1px solid #0073ea' : '1px solid #e6e9ef',
                  background: active ? '#e5f4ff' : '#fff',
                  justifyContent: 'flex-start',
                  padding: '6px 8px',
                }}
                onClick={() => setSelectedType(col.type)}
              >
                <Icon size={14} color={active ? '#0073ea' : '#676879'} />
                <span style={{ fontSize: 12.5 }}>{col.label}</span>
              </button>
            );
          })}
        </div>
        <button type="submit" className="primary-btn" style={{ width: '100%' }}>
          Create column
        </button>
      </form>
    </div>
  );
}
