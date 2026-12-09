import React, { useEffect, useRef } from 'react';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../../utils/constants';

export default function StatusPicker({
  anchorRect,
  currentValue,
  variant = 'status',
  onSelect,
  onClose,
}) {
  const ref = useRef(null);
  const options = variant === 'priority' ? PRIORITY_OPTIONS : STATUS_OPTIONS;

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

  const top = Math.min((anchorRect?.bottom || 200) + 4, window.innerHeight - 260);
  const left = Math.min(
    Math.max((anchorRect?.left || 200) - 26, 12),
    window.innerWidth - 210
  );

  return (
    <div
      ref={ref}
      className="popover-card status-picker-popover"
      style={{ top, left }}
    >
      {options.map((opt) => (
        <button
          key={opt.value || 'empty'}
          type="button"
          className="status-option-pill"
          style={{
            backgroundColor: opt.color,
            outline: currentValue === opt.value ? '2px solid #0073ea' : 'none',
            outlineOffset: 2,
          }}
          onClick={() => {
            onSelect(opt.value);
            onClose();
          }}
        >
          {opt.displayLabel || opt.label}
        </button>
      ))}
    </div>
  );
}
