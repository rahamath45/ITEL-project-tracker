import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  MoreHorizontal,
  Trash2,
  Pencil,
  Star,
  FolderKanban,
} from 'lucide-react';

export default function WorkspaceSidebar({
  workspace,
  projects,
  activeProjectId,
  boardData,
  peopleCount,
  isAdmin = false,
  onSelectProject,
  onOpenNewProject,
  onRenameProject,
  onDeleteProject,
  onRenameWorkspace,
  onToggleFavoriteProject,
  favoritesOnly,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarSearchOpen, setSidebarSearchOpen] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState('');
  const [renamingWs, setRenamingWs] = useState(false);
  const [wsNameDraft, setWsNameDraft] = useState('');
  const projectListRef = useRef(null);

  useEffect(() => {
    if (menuOpenId === null) return;
    const onMouseDown = (e) => {
      if (projectListRef.current && !projectListRef.current.contains(e.target)) {
        setMenuOpenId(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpenId(null);
    };
    document.addEventListener('pointerdown', onMouseDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onMouseDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [menuOpenId]);

  if (collapsed) {
    return (
      <aside className="workspace-sidebar collapsed">
        <button
          className="icon-btn"
          title="Expand workspace sidebar"
          onClick={() => setCollapsed(false)}
        >
          <ChevronsRight size={18} />
        </button>
      </aside>
    );
  }

  const visibleProjects = projects.filter((p) => {
    if (favoritesOnly && !p.is_favorite) return false;
    if (sidebarQuery.trim()) {
      return p.name.toLowerCase().includes(sidebarQuery.trim().toLowerCase());
    }
    return true;
  });

  const handleRenameSubmit = (projectId) => {
    if (renameText.trim()) {
      onRenameProject(projectId, renameText.trim());
    }
    setRenamingId(null);
  };

  // Compute live board stats for sidebar card
  const allItems = (boardData?.groups || []).flatMap((g) => g.items || []);
  const doneCount = allItems.filter((i) => i.status === 'Done').length;
  const pct = allItems.length ? Math.round((doneCount / allItems.length) * 100) : 0;

  return (
    <aside className="workspace-sidebar">
      <div>
        <div className="sidebar-top-header">
          <span className="sidebar-title">Workspace</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <button
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              title="Search projects"
              onClick={() => setSidebarSearchOpen((prev) => !prev)}
            >
              <Search size={14} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              title="Collapse sidebar"
              onClick={() => setCollapsed(true)}
            >
              <ChevronsLeft size={16} />
            </button>
          </div>
        </div>

        <div className="workspace-selector-row">
          {renamingWs ? (
            <input
              type="text"
              className="form-input"
              style={{ flex: 1, height: 36, fontSize: 13 }}
              value={wsNameDraft}
              autoFocus
              onChange={(e) => setWsNameDraft(e.target.value)}
              onBlur={() => {
                setRenamingWs(false);
                if (wsNameDraft.trim() && workspace?.id) {
                  onRenameWorkspace(workspace.id, wsNameDraft.trim());
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setRenamingWs(false);
                  if (wsNameDraft.trim() && workspace?.id) {
                    onRenameWorkspace(workspace.id, wsNameDraft.trim());
                  }
                }
                if (e.key === 'Escape') setRenamingWs(false);
              }}
            />
          ) : (
            <button
              className="workspace-dropdown-btn"
              type="button"
              title={isAdmin ? 'Click to rename workspace' : workspace?.name || 'Main workspace'}
              style={{ cursor: isAdmin ? 'pointer' : 'default' }}
              onClick={() => {
                if (isAdmin) {
                  setWsNameDraft(workspace?.name || 'Main workspace');
                  setRenamingWs(true);
                }
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span className="workspace-badge">{workspace?.icon_letter || 'H'}</span>
                <span
                  style={{
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {workspace?.name || 'Main workspace'}
                </span>
              </span>
              {isAdmin && <Pencil size={13} color="#64748b" />}
            </button>
          )}

          <button
            className="add-square-btn"
            title="Create new project"
            onClick={onOpenNewProject}
          >
            <Plus size={16} />
          </button>
        </div>

        {sidebarSearchOpen && (
          <div style={{ marginBottom: 8 }}>
            <input
              type="text"
              className="form-input"
              style={{ height: 30, fontSize: 12.5 }}
              placeholder="Filter projects..."
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              autoFocus
            />
          </div>
        )}

        <div className="sidebar-section-header">
          <span>{favoritesOnly ? 'Starred Projects' : 'Projects'}</span>
          <button
            className="icon-btn"
            style={{ width: 24, height: 24 }}
            title="Add new project"
            onClick={onOpenNewProject}
          >
            <Plus size={15} />
          </button>
        </div>

        <div className="project-list" ref={projectListRef}>
          {visibleProjects.map((project) => {
            const isActive = project.id === activeProjectId;
            return (
              <div
                key={project.id}
                className={`project-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (renamingId !== project.id) {
                    onSelectProject(project.id);
                    setMenuOpenId(null);
                  }
                }}
              >
                <div className="project-nav-left">
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: project.accent_color || '#2563eb',
                      flexShrink: 0,
                    }}
                  />
                  {renamingId === project.id ? (
                    <input
                      className="inline-title-input"
                      style={{ height: 24 }}
                      value={renameText}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRenameText(e.target.value)}
                      onBlur={() => handleRenameSubmit(project.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSubmit(project.id);
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                    />
                  ) : (
                    <span className="project-nav-name">{project.name}</span>
                  )}
                </div>

                <div
                  className="project-nav-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    className="icon-btn"
                    style={{ width: 22, height: 22 }}
                    onClick={() =>
                      setMenuOpenId((prev) => (prev === project.id ? null : project.id))
                    }
                  >
                    <MoreHorizontal size={14} />
                  </button>
                </div>

                {menuOpenId === project.id && (
                  <div
                    className="dropdown-menu"
                    style={{ right: 4, top: 34 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isAdmin && (
                      <button
                        className="dropdown-item"
                        onClick={() => {
                          setRenamingId(project.id);
                          setRenameText(project.name);
                          setMenuOpenId(null);
                        }}
                      >
                        <Pencil size={14} />
                        <span>Rename project</span>
                      </button>
                    )}
                    <button
                      className="dropdown-item"
                      onClick={() => {
                        onToggleFavoriteProject(project.id, !project.is_favorite);
                        setMenuOpenId(null);
                      }}
                    >
                      <Star
                        size={14}
                        fill={project.is_favorite ? '#f59e0b' : 'none'}
                        color={project.is_favorite ? '#f59e0b' : '#0f172a'}
                      />
                      <span>
                        {project.is_favorite ? 'Remove star' : 'Star project'}
                      </span>
                    </button>
                    {isAdmin && projects.length > 1 && (
                      <button
                        className="dropdown-item danger"
                        onClick={() => {
                          onDeleteProject(project.id);
                          setMenuOpenId(null);
                        }}
                      >
                        <Trash2 size={14} />
                        <span>Delete project</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Project Pulse Card (distinct professional widget) */}
      <div className="sidebar-stats-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: '#0f172a',
            }}
          >
            <FolderKanban size={14} color="#2563eb" />
            Board Pulse
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#2563eb' }}>
            {pct}% Done
          </span>
        </div>

        <div
          style={{
            height: 6,
            borderRadius: 999,
            background: '#e2e8f0',
            overflow: 'hidden',
            marginBottom: 10,
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #2563eb, #10b981)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11.5,
            color: '#64748b',
          }}
        >
          <span>{(boardData?.groups || []).length} Groups</span>
          <span>{allItems.length} Tasks</span>
          <span>{peopleCount} Members</span>
        </div>
      </div>
    </aside>
  );
}
