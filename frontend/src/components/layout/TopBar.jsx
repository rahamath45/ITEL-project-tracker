import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Bell,
  Inbox,
  UserPlus,
  Plus,
  LogOut,
  CheckCheck,
  History,
  MessageSquare,
  KeyRound,
} from 'lucide-react';
import { api } from '../../api/client';
import ItelLogo from './ItelLogo';

function formatShortTime(iso) {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function TopBar({
  currentUser,
  isAdmin,
  boardData,
  projects,
  onSelectProject,
  onOpenAdminUsers,
  onOpenNewProject,
  onOpenActivityLog,
  onOpenChangePassword,
  onLogout,
}) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // 'notifications' | 'inbox' | 'profile'

  const [notifications, setNotifications] = useState([]);
  const [inboxItems, setInboxItems] = useState([]);
  const [notifSeenId, setNotifSeenId] = useState(() =>
    Number(localStorage.getItem('itel_notif_seen_id') || 0)
  );
  const [inboxSeenId, setInboxSeenId] = useState(() =>
    Number(localStorage.getItem('itel_inbox_seen_id') || 0)
  );

  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const rightRef = useRef(null);

  const refreshFeeds = useCallback(async () => {
    try {
      const [logs, updates] = await Promise.all([
        api.getActivityLogs({ limit: 15 }),
        api.getInboxUpdates(),
      ]);
      setNotifications(logs || []);
      setInboxItems(updates || []);
    } catch {
      // ignore background refresh error
    }
  }, []);

  useEffect(() => {
    refreshFeeds();
  }, [refreshFeeds, boardData]);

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
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const unreadNotifCount = notifications.filter((n) => n.id > notifSeenId).length;
  const unreadInboxCount = inboxItems.filter((u) => u.id > inboxSeenId).length;

  const markNotifsRead = () => {
    const maxId = notifications[0]?.id || notifSeenId;
    setNotifSeenId(maxId);
    localStorage.setItem('itel_notif_seen_id', String(maxId));
  };

  const markInboxRead = () => {
    const maxId = inboxItems[0]?.id || inboxSeenId;
    setInboxSeenId(maxId);
    localStorage.setItem('itel_inbox_seen_id', String(maxId));
  };

  const trimmed = query.trim().toLowerCase();
  const matchedProjects = trimmed
    ? projects.filter((p) => p.name.toLowerCase().includes(trimmed))
    : [];

  const matchedItems = [];
  if (trimmed && boardData?.groups) {
    for (const grp of boardData.groups) {
      if (grp.title.toLowerCase().includes(trimmed)) {
        matchedItems.push({ type: 'Group', title: grp.title, group: boardData.project?.name || 'Board' });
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
          title="iTEL Project Tracker"
          onClick={() => projects[0] && onSelectProject(projects[0].id)}
        >
          <ItelLogo variant="dark" height={22} />
          <span className="brand-name-text">iTEL Project Tracker</span>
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
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="top-bar-kbd">Ctrl K</span>

        {focused && trimmed && (
          <div className="global-search-dropdown">
            {matchedProjects.length === 0 && matchedItems.length === 0 ? (
              <div style={{ padding: '10px', color: '#64748b', fontSize: 13 }}>
                No matching projects or items found
              </div>
            ) : (
              <>
                {matchedProjects.map((p) => (
                  <button
                    key={`p-${p.id}`}
                    className="global-search-item"
                    onClick={() => {
                      onSelectProject(p.id);
                      setFocused(false);
                      setQuery('');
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
                    className="global-search-item"
                    onClick={() => setFocused(false)}
                  >
                    <span>{m.title}</span>
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      {m.type} · {m.group}
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <div className="top-bar-right" ref={rightRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className="top-create-btn"
          onClick={onOpenNewProject}
        >
          <Plus size={14} />
          <span>New Project</span>
        </button>

        {/* Notifications Bell */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-btn"
            title="Notifications (Activity Feed)"
            onClick={() => {
              const next = openMenu === 'notifications' ? null : 'notifications';
              setOpenMenu(next);
              if (next) refreshFeeds();
            }}
          >
            <Bell size={18} strokeWidth={1.8} />
            {unreadNotifCount > 0 && (
              <span className="badge-count">{unreadNotifCount > 9 ? '9+' : unreadNotifCount}</span>
            )}
          </button>

          {openMenu === 'notifications' && (
            <div
              className="dropdown-menu"
              style={{
                right: 0,
                top: 40,
                width: 340,
                padding: 0,
                overflow: 'hidden',
                color: '#0f172a',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderBottom: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>Notifications</span>
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={markNotifsRead}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11.5,
                      color: '#2563eb',
                      fontWeight: 600,
                    }}
                  >
                    <CheckCheck size={13} />
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: '#64748b', fontSize: 12.5 }}>
                    No recent activity notifications.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="dropdown-item"
                      style={{
                        borderRadius: 0,
                        borderBottom: '1px solid #f1f5f9',
                        padding: '10px 14px',
                        alignItems: 'flex-start',
                        background: n.id > notifSeenId ? '#eff6ff' : '#ffffff',
                      }}
                      onClick={() => {
                        markNotifsRead();
                        if (n.project_id) onSelectProject(n.project_id);
                        setOpenMenu(null);
                      }}
                    >
                      <span
                        className="avatar-circle"
                        style={{
                          width: 26,
                          height: 26,
                          fontSize: 10.5,
                          backgroundColor: n.actor_color || '#40389c',
                          marginTop: 2,
                        }}
                      >
                        {n.actor_initials || 'S'}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>
                          <strong>{n.actor_name}</strong> · {n.action}{' '}
                          {n.item_title ? <strong>{n.item_title}</strong> : null}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                          {n.details || n.project_name} · {formatShortTime(n.created_at)}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <button
                type="button"
                className="dropdown-item"
                style={{
                  justifyContent: 'center',
                  padding: 10,
                  color: '#2563eb',
                  fontWeight: 600,
                  borderTop: '1px solid #e2e8f0',
                }}
                onClick={() => {
                  markNotifsRead();
                  onOpenActivityLog();
                  setOpenMenu(null);
                }}
              >
                <History size={14} />
                <span>Open Full Activity Log</span>
              </button>
            </div>
          )}
        </div>

        {/* Updates Inbox */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-btn"
            title="Updates Inbox"
            onClick={() => {
              const next = openMenu === 'inbox' ? null : 'inbox';
              setOpenMenu(next);
              if (next) refreshFeeds();
            }}
          >
            <Inbox size={18} strokeWidth={1.8} />
            {unreadInboxCount > 0 && (
              <span className="badge-count">{unreadInboxCount > 9 ? '9+' : unreadInboxCount}</span>
            )}
          </button>

          {openMenu === 'inbox' && (
            <div
              className="dropdown-menu"
              style={{
                right: 0,
                top: 40,
                width: 340,
                padding: 0,
                overflow: 'hidden',
                color: '#0f172a',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderBottom: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>Updates Inbox</span>
                {unreadInboxCount > 0 && (
                  <button
                    type="button"
                    onClick={markInboxRead}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11.5,
                      color: '#2563eb',
                      fontWeight: 600,
                    }}
                  >
                    <CheckCheck size={13} />
                    Mark read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {inboxItems.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 12.5 }}>
                    <MessageSquare size={22} color="#cbd5e1" style={{ marginBottom: 6 }} />
                    <div>No updates posted yet.</div>
                  </div>
                ) : (
                  inboxItems.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="dropdown-item"
                      style={{
                        borderRadius: 0,
                        borderBottom: '1px solid #f1f5f9',
                        padding: '10px 14px',
                        alignItems: 'flex-start',
                        background: u.id > inboxSeenId ? '#eff6ff' : '#ffffff',
                      }}
                      onClick={() => {
                        markInboxRead();
                        if (u.project_id) onSelectProject(u.project_id);
                        setOpenMenu(null);
                      }}
                    >
                      <span
                        className="avatar-circle"
                        style={{
                          width: 26,
                          height: 26,
                          fontSize: 10.5,
                          backgroundColor: u.author_color || '#40389c',
                          marginTop: 2,
                        }}
                      >
                        {u.author_initials || 'N'}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12.5 }}>
                          <strong>{u.author_name || 'Member'}</strong> on{' '}
                          <strong>{u.item_title}</strong>
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            color: '#334155',
                            marginTop: 2,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {u.body}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          {u.project_name} · {u.group_name} · {formatShortTime(u.created_at)}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Admin Manage Users shortcut (Admin only) */}
        {isAdmin && (
          <button
            type="button"
            className="icon-btn"
            title="Admin: Add / Manage Users"
            onClick={onOpenAdminUsers}
          >
            <UserPlus size={18} strokeWidth={1.8} />
          </button>
        )}

        {/* User Account Menu */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="avatar-circle"
            title={`${currentUser?.name || 'User'} — Account`}
            onClick={() => setOpenMenu((m) => (m === 'profile' ? null : 'profile'))}
            style={{
              width: 32,
              height: 32,
              fontSize: 13,
              backgroundColor: currentUser?.avatar_color || '#40389c',
              marginLeft: 2,
              cursor: 'pointer',
            }}
          >
            {currentUser?.initials || 'U'}
          </button>

          {openMenu === 'profile' && (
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
                  setOpenMenu(null);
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
                  setOpenMenu(null);
                  onLogout();
                }}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
