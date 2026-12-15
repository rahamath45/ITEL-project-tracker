import React, { useState, useEffect, useRef } from 'react';
import {
  MoreHorizontal,
  Plus,
  Download,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';

export default function BoardHeader({
  project,
  groups = [],
  people = [],
  allCollapsed = false,
  onTriggerNewGroup,
  onToggleCollapseAll,
  onOpenInviteModal,
  onExportCsv,
}) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef(null);

  useEffect(() => {
    const onMouseDown = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setMoreMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('pointerdown', onMouseDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onMouseDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  const totalTasks = groups.reduce((acc, g) => acc + (g.items?.length || 0), 0);

  return (
    <div className="board-header-wrap board-header-clean">
      <div className="board-title-row">
        <div className="board-title-left">
          <span
            className="board-accent-pill"
            style={{ backgroundColor: project?.accent_color || '#2563eb' }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="board-title-text">{project?.name}</h1>
              <span className="board-meta-chip">
                {groups.length} {groups.length === 1 ? 'Group' : 'Groups'} · {totalTasks}{' '}
                {totalTasks === 1 ? 'Task' : 'Tasks'}
              </span>
            </div>
            {project?.description && (
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                {project.description}
              </div>
            )}
          </div>
        </div>

        <div className="board-header-actions">
          <button
            type="button"
            className="person-avatars-stack board-avatars-trigger"
            title="View workspace team members"
            onClick={onOpenInviteModal}
          >
            {people.slice(0, 4).map((p) => (
              <span
                key={p.id}
                className="avatar-circle"
                title={`${p.name} (${p.role})`}
                style={{
                  width: 28,
                  height: 28,
                  fontSize: 11.5,
                  backgroundColor: p.avatar_color,
                }}
              >
                {p.initials}
              </span>
            ))}
            {people.length > 4 && (
              <span
                className="avatar-circle"
                style={{
                  width: 28,
                  height: 28,
                  fontSize: 10.5,
                  backgroundColor: '#475569',
                }}
              >
                +{people.length - 4}
              </span>
            )}
          </button>

          <button
            type="button"
            className="primary-btn header-new-group-btn"
            onClick={onTriggerNewGroup}
          >
            <Plus size={15} />
            <span>New Group</span>
          </button>

          <div style={{ position: 'relative' }} ref={moreMenuRef}>
            <button
              type="button"
              className="icon-btn"
              title="Board options"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
            >
              <MoreHorizontal size={18} />
            </button>

            {moreMenuOpen && (
              <div className="dropdown-menu" style={{ right: 0, top: 36 }}>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onToggleCollapseAll();
                    setMoreMenuOpen(false);
                  }}
                >
                  {allCollapsed ? <ChevronsUpDown size={14} /> : <ChevronsDownUp size={14} />}
                  <span>{allCollapsed ? 'Expand all groups' : 'Collapse all groups'}</span>
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onExportCsv();
                    setMoreMenuOpen(false);
                  }}
                >
                  <Download size={14} />
                  <span>Export board CSV</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
