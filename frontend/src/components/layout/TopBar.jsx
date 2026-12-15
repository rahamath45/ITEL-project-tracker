import React, { useState, useEffect, useRef } from 'react';
import { Search, LogOut, KeyRound, X } from 'lucide-react';
import ItelLogo from './ItelLogo';

export default function TopBar({
  currentUser,
  isAdmin,
  boardData,
  projects,
  searchQuery,
  onSearchChange,
  onSelectProject,
  onOpenChangePassword,
  onLogout,
}) {
  const [focused, setFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const rightRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setFocused(false);
      }
      if (rightRef.current && !rightRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const trimmed = (searchQuery || '').trim().toLowerCase();
  const matchedProjects = trimmed
    ? projects.filter((p) => p.name.toLowerCase().includes(trimmed))
    : [];

  const matchedItems = [];
  if (trimmed && boardData?.groups) {
    for (const grp of boardData.groups) {
      if (grp.title.toLowerCase().includes(trimmed)) {
        matchedItems.push({
          type: 'Group',
          title: grp.title,
          group: boardData.project?.name || 'Board',
        });
      }
      for (const item of grp.items || []) {
        if (item.title.toLowerCase().includes(trimmed)) {
          matchedItems.push({ type: 'Item', title: item.title, group: grp.title });
        }
        for (const sub of item.subitems || []) {
          if (sub.title.toLowerCase().includes(trimmed)) {
            matchedItems.push({
              type: 'Subitem',
              title: sub.title,
              group: `${grp.title} / ${item.title}`,
            });
          }
        }
      }
    }
  }

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          className="brand-logo-btn"
          type="button"
          title="Hashtic Tracker"
          onClick={() => projects[0] && onSelectProject(projects[0].id)}
        >
          <ItelLogo variant="dark" height={22} />
          <span className="brand-name-text">Hashtic Tracker</span>
        </button>
        <span className="brand-tag-pill">iTEL Foundation</span>
      </div>

      <div className="top-bar-search-wrap" ref={wrapRef}>
        <Search size={14} className="top-bar-search-icon" />
        <input
          ref={inputRef}
          type="text"
          className="top-bar-search"
          placeholder="Search projects, tasks, or subitems..."
          value={searchQuery}
          onFocus={() => setFocused(true)}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery ? (
          <button
            type="button"
            className="top-bar-clear-btn"
            title="Clear search"
            onClick={() => onSearchChange('')}
          >
            <X size={13} />
          </button>
        ) : (
          <span className="top-bar-kbd">Ctrl K</span>
        )}

        {focused && trimmed && (matchedProjects.length > 0 || matchedItems.length > 0) && (
          <div className="global-search-dropdown">
            {matchedProjects.map((p) => (
              <button
                key={`p-${p.id}`}
                type="button"
                className="global-search-item"
                onClick={() => {
                  onSelectProject(p.id);
                  setFocused(false);
                  onSearchChange('');
                }}
              >
                <span style={{ fontWeight: 500 }}>{p.name}</span>
                <span style={{ fontSize: 11, color: '#2563eb', fontWeight: 600 }}>
                  Project
                </span>
              </button>
            ))}
            {matchedItems.map((m, idx) => (
              <button
                key={`i-${idx}`}
                type="button"
                className="global-search-item"
                onClick={() => setFocused(false)}
              >
                <span>{m.title}</span>
                <span style={{ fontSize: 11, color: '#64748b' }}>
                  {m.type} · {m.group}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="top-bar-right" ref={rightRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className="avatar-circle"
          title={`${currentUser?.name || 'User'} — Account`}
          onClick={() => setProfileOpen((prev) => !prev)}
          style={{
            width: 32,
            height: 32,
            fontSize: 13,
            backgroundColor: currentUser?.avatar_color || '#40389c',
            cursor: 'pointer',
          }}
        >
          {currentUser?.initials || 'U'}
        </button>

        {profileOpen && (
          <div
            className="dropdown-menu"
            style={{ right: 0, top: 40, minWidth: 230, color: '#0f172a' }}
          >
            <div style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>{currentUser?.name}</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: isAdmin ? '#6d28d9' : '#0369a1',
                    background: isAdmin ? '#ede9fe' : '#e0f2fe',
                    padding: '1px 6px',
                    borderRadius: 4,
                    textTransform: 'uppercase',
                  }}
                >
                  {isAdmin ? 'Admin' : 'User'}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                {currentUser?.email}
              </div>
            </div>
            <button
              type="button"
              className="dropdown-item"
              onClick={() => {
                setProfileOpen(false);
                onOpenChangePassword();
              }}
            >
              <KeyRound size={14} />
              <span>Change Password</span>
            </button>
            <button
              type="button"
              className="dropdown-item danger"
              onClick={() => {
                setProfileOpen(false);
                onLogout();
              }}
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
