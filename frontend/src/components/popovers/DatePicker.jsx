import React, { useEffect, useRef } from 'react';

function getIsoOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function DatePicker({
  anchorRect,
  currentValue,
  onSelect,
  onClose,
}) {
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

  const top = Math.min((anchorRect?.bottom || 200) + 4, window.innerHeight - 210);
  const left = Math.min(
    Math.max((anchorRect?.left || 200) - 50, 12),
    window.innerWidth - 250
  );

  return (
    <div
      ref={ref}
      className="popover-card"
      style={{ top, left, width: 230, padding: 12 }}
    >
      <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
        Select date
      </div>
      <input
        type="date"
        className="form-input"
        style={{ height: 34, marginBottom: 10 }}
        value={currentValue || ''}
        onChange={(e) => {
          onSelect(e.target.value || null);
          onClose();
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <button
          type="button"
          className="dropdown-item"
          onClick={() => {
            onSelect(getIsoOffset(0));
            onClose();
          }}
        >
          Today
        </button>
        <button
          type="button"
          className="dropdown-item"
          onClick={() => {
            onSelect(getIsoOffset(1));
            onClose();
          }}
        >
          Tomorrow
        </button>
        <button
          type="button"
          className="dropdown-item"
          onClick={() => {
            onSelect(getIsoOffset(7));
            onClose();
          }}
        >
          Next week
        </button>
        {currentValue && (
          <button
            type="button"
            className="dropdown-item danger"
            onClick={() => {
              onSelect(null);
              onClose();
            }}
          >
            Clear date
          </button>
        )}
      </div>
    </div>
  );
}
