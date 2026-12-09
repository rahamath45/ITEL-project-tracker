import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  MoreHorizontal,
  Plus,
  Table2,
  Kanban,
  Pencil,
  Trash2,
  UserPlus,
  FolderPlus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  BarChart3,
  Zap,
  CheckSquare,
  History,
  Download,
} from 'lucide-react';

export default function BoardHeader({
  project,
  groups = [],
  people,
  isAdmin = false,
  activeView,
  onChangeView,
  onRenameProject,
  onDeleteProject,
  onTriggerNewGroup,
  onOpenInviteModal,
  onExportCsv,
  canDeleteProject,
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(project?.name || '');
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const titleMenuRef = useRef(null);
  const moreMenuRef = useRef(null);

  useEffect(() => {
    const onMouseDown = (e) => {
      if (titleMenuRef.current && !titleMenuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setMoreMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onMouseDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onMouseDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  const commitTitle = () => {
    setEditingTitle(false);
    if (titleValue.trim() && titleValue.trim() !== project.name) {
      onRenameProject(project.id, titleValue.trim());
    }
  };

  // Compute live board KPIs
  const allItems = groups.flatMap((g) => g.items || []);
  const totalTasks = allItems.length;
  const totalSubitems = allItems.reduce((acc, it) => acc + (it.subitems?.length || 0), 0);
  const workingCount = allItems.filter((it) => it.status === 'Working on it').length;
  const stuckCount = allItems.filter((it) => it.status === 'Stuck').length;
  const doneCount = allItems.filter((it) => it.status === 'Done').length;
  const completionPct = totalTasks ? Math.round((doneCount / totalTasks) * 100) : 0;

  return (
    <div className="board-header-wrap">
      <div className="board-title-row">
        <div className="board-title-left" ref={titleMenuRef}>
          <span
            style={{
              width: 10,
              height: 28,
              borderRadius: 5,
              backgroundColor: project?.accent_color || '#2563eb',
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {editingTitle && isAdmin ? (
                <input
                  className="board-title-input"
                  value={titleValue}
                  autoFocus
                  onChange={(e) => setTitleValue(e.target.value)}
                  onBlur={commitTitle}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTitle();
                    if (e.key === 'Escape') setEditingTitle(false);
                  }}
                />
              ) : (
                <h1
                  className="board-title-text"
                  style={{ cursor: isAdmin ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (isAdmin) {
                      setTitleValue(project?.name || '');
                      setEditingTitle(true);
                    }
                  }}
                  title={isAdmin ? 'Click to rename project' : project?.name}
                >
                  {project?.name}
                </h1>
              )}

              <button
                className="icon-btn"
                style={{ width: 26, height: 26 }}
                onClick={() => setMenuOpen((prev) => !prev)}
                title="Project actions"
              >
                <ChevronDown size={17} />
              </button>
            </div>

            {project?.description && (
              <div style={{ fontSize: 12.5, color: '#64748b', paddingLeft: 6 }}>
                {project.description}
              </div>
            )}
          </div>

          {menuOpen && (
            <div className="dropdown-menu" style={{ top: 44, left: 16 }}>
              {isAdmin && (
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setTitleValue(project?.name || '');
                    setEditingTitle(true);
                    setMenuOpen(false);
                  }}
                >
                  <Pencil size={14} />
                  <span>Rename project</span>
                </button>
              )}
              <button
                className="dropdown-item"
                onClick={() => {
                  onTriggerNewGroup();
                  setMenuOpen(false);
                }}
              >
                <Plus size={14} />
                <span>Add new group</span>
              </button>
              {isAdmin && canDeleteProject && (
                <button
                  className="dropdown-item danger"
                  onClick={() => {
                    onDeleteProject(project.id);
                    setMenuOpen(false);
                  }}
                >
                  <Trash2 size={14} />
                  <span>Delete project</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="board-header-actions">
          <button
            type="button"
            className="header-action-pill"
            onClick={onTriggerNewGroup}
          >
            <FolderPlus size={15} color="#2563eb" />
            <span>Add group</span>
          </button>

          <div className="person-avatars-stack" style={{ marginRight: 4 }}>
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
          </div>

          <button
            type="button"
            className="invite-btn"
            onClick={onOpenInviteModal}
          >
            <UserPlus size={14} />
            <span>Team ({people.length})</span>
          </button>

          <div style={{ position: 'relative' }} ref={moreMenuRef}>
            <button
              type="button"
              className="icon-btn"
              title="More board options"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
            >
              <MoreHorizontal size={18} />
            </button>

            {moreMenuOpen && (
              <div className="dropdown-menu" style={{ right: 0, top: 36 }}>
                {isAdmin && (
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setTitleValue(project?.name || '');
                      setEditingTitle(true);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Pencil size={14} />
                    <span>Rename project</span>
                  </button>
                )}
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onTriggerNewGroup();
                    setMoreMenuOpen(false);
                  }}
                >
                  <Plus size={14} />
                  <span>Add new group</span>
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onChangeView('activity');
                    setMoreMenuOpen(false);
                  }}
                >
                  <History size={14} />
                  <span>View Activity Log</span>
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
                {isAdmin && canDeleteProject && (
                  <button
                    type="button"
                    className="dropdown-item danger"
                    onClick={() => {
                      onDeleteProject(project.id);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Trash2 size={14} />
                    <span>Delete project</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Creative Bento KPI Strip */}
      <div className="kpi-bento-strip">
        <div className="kpi-bento-card">
          <div>
            <div className="kpi-label">Total Work Items</div>
            <div className="kpi-value">
              {totalTasks}
              <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b', marginLeft: 6 }}>
                +{totalSubitems} subitems
              </span>
            </div>
          </div>
          <Layers size={20} color="#2563eb" />
        </div>

        <div className="kpi-bento-card">
          <div>
            <div className="kpi-label">In Progress</div>
            <div className="kpi-value" style={{ color: '#d97706' }}>{workingCount}</div>
          </div>
          <Clock size={20} color="#f59e0b" />
        </div>

        <div className="kpi-bento-card">
          <div>
            <div className="kpi-label">Blocked / Stuck</div>
            <div className="kpi-value" style={{ color: stuckCount > 0 ? '#dc2626' : '#0f172a' }}>
              {stuckCount}
            </div>
          </div>
          <AlertTriangle size={20} color={stuckCount > 0 ? '#ef4444' : '#94a3b8'} />
        </div>

        <div className="kpi-bento-card">
          <div style={{ flex: 1, marginRight: 10 }}>
            <div className="kpi-label">Completion Rate</div>
            <div className="kpi-value" style={{ color: '#059669' }}>{completionPct}%</div>
          </div>
          <CheckCircle2 size={20} color="#10b981" />
        </div>
      </div>

      <div className="board-views-row">
        <button
          type="button"
          className={`board-view-tab ${activeView === 'table' ? 'active' : ''}`}
          onClick={() => onChangeView('table')}
        >
          <Table2 size={14} />
          <span>Workstreams</span>
        </button>

        <button
          type="button"
          className={`board-view-tab ${activeView === 'kanban' ? 'active' : ''}`}
          onClick={() => onChangeView('kanban')}
        >
          <Kanban size={14} />
          <span>Status Board</span>
        </button>

        <button
          type="button"
          className={`board-view-tab ${activeView === 'mywork' ? 'active' : ''}`}
          onClick={() => onChangeView('mywork')}
        >
          <CheckSquare size={14} />
          <span>My Work</span>
        </button>

        <button
          type="button"
          className={`board-view-tab ${activeView === 'insights' ? 'active' : ''}`}
          onClick={() => onChangeView('insights')}
        >
          <BarChart3 size={14} />
          <span>Insights</span>
        </button>

        <button
          type="button"
          className={`board-view-tab ${activeView === 'automate' ? 'active' : ''}`}
          onClick={() => onChangeView('automate')}
        >
          <Zap size={14} />
          <span>Automate</span>
        </button>

        <button
          type="button"
          className={`board-view-tab ${activeView === 'activity' ? 'active' : ''}`}
          onClick={() => onChangeView('activity')}
        >
          <History size={14} />
          <span>Activity Log</span>
        </button>
      </div>
    </div>
  );
}
