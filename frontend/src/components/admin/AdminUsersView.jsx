import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Plus,
  Search,
  MoreHorizontal,
  Shield,
  Users,
  UserCheck,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import AddUserModal from './AddUserModal';

function formatRelativeSignIn(iso) {
  if (!iso) return 'Never';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} h ago`;
  return `${Math.floor(diffSec / 86400)} days ago`;
}

function formatAddedDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminUsersView({ currentUser, onPeopleChanged }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const tableRef = useRef(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.adminGetUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (openMenuId === null) return;
    const onMouseDown = (e) => {
      if (tableRef.current && !tableRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId]);

  const handleToggleSignIn = async (u) => {
    setOpenMenuId(null);
    await api.adminUpdateUser(u.id, { can_sign_in: !u.can_sign_in });
    await loadUsers();
    onPeopleChanged();
  };

  const handleToggleRole = async (u) => {
    setOpenMenuId(null);
    const nextRole = u.account_role === 'admin' ? 'user' : 'admin';
    await api.adminUpdateUser(u.id, { account_role: nextRole });
    await loadUsers();
    onPeopleChanged();
  };

  const handleDeleteUser = async (u) => {
    setOpenMenuId(null);
    await api.adminDeleteUser(u.id);
    await loadUsers();
    onPeopleChanged();
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setResetError('');
    try {
      await api.adminUpdateUser(resetTarget.id, { password: newPassword });
      setResetTarget(null);
      setNewPassword('');
      await loadUsers();
    } catch (err) {
      setResetError(err.message || 'Could not reset password');
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  const adminCount = users.filter((u) => u.account_role === 'admin').length;
  const userCount = users.filter((u) => u.account_role === 'user').length;
  const activeClients = users.filter(
    (u) => u.account_role === 'user' && u.can_sign_in
  ).length;
  const registeredCount = users.filter((u) => u.is_registered).length;

  return (
    <div style={{ padding: '24px 32px', overflowY: 'auto', flex: 1, background: '#f8fafc' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 20,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700 }}>
            Users
          </h1>
          <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
            Users sign in with the credentials you give them. Admins see everything
            and can manage boards, users, and the permanent audit log.
          </p>
        </div>

        <button
          type="button"
          className="primary-btn"
          style={{
            backgroundColor: '#f5821f',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            height: 36,
            padding: '0 16px',
          }}
          onClick={() => setAddModalOpen(true)}
        >
          <Plus size={15} />
          <span>Add user</span>
        </button>
      </div>

      {/* 4 Admin KPI Cards matching screenshot */}
      <div className="kpi-bento-strip" style={{ marginBottom: 20 }}>
        <div className="kpi-bento-card" style={{ background: '#ffffff' }}>
          <div>
            <div className="kpi-label" style={{ textTransform: 'uppercase', fontSize: 11 }}>
              ADMINS
            </div>
            <div className="kpi-value">{adminCount}</div>
          </div>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: '#f3e8ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Shield size={17} color="#7c3aed" />
          </div>
        </div>

        <div className="kpi-bento-card" style={{ background: '#ffffff' }}>
          <div>
            <div className="kpi-label" style={{ textTransform: 'uppercase', fontSize: 11 }}>
              USERS
            </div>
            <div className="kpi-value">{userCount}</div>
          </div>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: '#ffedd5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Users size={17} color="#f5821f" />
          </div>
        </div>

        <div className="kpi-bento-card" style={{ background: '#ffffff' }}>
          <div>
            <div className="kpi-label" style={{ textTransform: 'uppercase', fontSize: 11 }}>
              ACTIVE USERS
            </div>
            <div className="kpi-value">{activeClients}</div>
          </div>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: '#dcfce7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserCheck size={17} color="#059669" />
          </div>
        </div>

        <div className="kpi-bento-card" style={{ background: '#ffffff' }}>
          <div>
            <div className="kpi-label" style={{ textTransform: 'uppercase', fontSize: 11 }}>
              REGISTERED CREDENTIALS
            </div>
            <div className="kpi-value">{registeredCount}</div>
          </div>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: '#eff6ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KeyRound size={17} color="#2563eb" />
          </div>
        </div>
      </div>

      {/* Users Table Card */}
      <div
        ref={tableRef}
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          boxShadow: 'var(--shadow-card)',
          overflow: 'visible',
        }}
      >
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ position: 'relative', maxWidth: 280 }}>
            <Search
              size={14}
              color="#94a3b8"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="form-input"
              style={{ height: 34, paddingLeft: 32, fontSize: 13 }}
              placeholder="Search name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 28, color: '#64748b' }}>Loading users...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr
                style={{
                  background: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  fontSize: 12,
                  color: '#64748b',
                  textAlign: 'left',
                }}
              >
                <th style={{ padding: '11px 16px' }}>Account</th>
                <th style={{ padding: '11px 14px' }}>Role</th>
                <th style={{ padding: '11px 14px' }}>Team Title</th>
                <th style={{ padding: '11px 14px' }}>Status</th>
                <th style={{ padding: '11px 14px' }}>Last sign-in</th>
                <th style={{ padding: '11px 14px' }}>Added</th>
                <th style={{ padding: '11px 14px', width: 52 }} />
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr
                    key={u.id}
                    style={{ borderBottom: '1px solid #f1f5f9', fontSize: 13.5 }}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          className="avatar-circle"
                          style={{
                            width: 30,
                            height: 30,
                            fontSize: 12,
                            backgroundColor: u.avatar_color,
                          }}
                        >
                          {u.initials}
                        </span>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>
                              {u.name}
                            </span>
                            {u.account_role === 'admin' && (
                              <span className="admin-role-pill">ADMIN</span>
                            )}
                            {isSelf && <span className="you-pill">YOU</span>}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: '12px 14px', fontWeight: 500 }}>
                      {u.account_role === 'admin' ? 'Admin' : 'User'}
                    </td>

                    <td style={{ padding: '12px 14px', color: '#475569' }}>
                      {u.role || 'Member'}
                    </td>

                    <td style={{ padding: '12px 14px' }}>
                      {!u.is_registered ? (
                        <span className="status-badge-pill muted">No password</span>
                      ) : u.can_sign_in ? (
                        <span className="status-badge-pill active">● Active</span>
                      ) : (
                        <span className="status-badge-pill paused">● Paused</span>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 12.5 }}>
                      {formatRelativeSignIn(u.last_login_at)}
                    </td>

                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 12.5 }}>
                      {formatAddedDate(u.created_at)}
                    </td>

                    <td style={{ padding: '12px 14px', position: 'relative' }}>
                      {!isSelf && (
                        <>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === u.id ? null : u.id))
                            }
                          >
                            <MoreHorizontal size={16} />
                          </button>

                          {openMenuId === u.id && (
                            <div className="dropdown-menu" style={{ right: 14, top: 42 }}>
                              <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => handleToggleSignIn(u)}
                              >
                                {u.can_sign_in ? (
                                  <>
                                    <PauseCircle size={14} />
                                    <span>Pause sign-in</span>
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle size={14} />
                                    <span>Enable sign-in</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => handleToggleRole(u)}
                              >
                                <Shield size={14} />
                                <span>
                                  {u.account_role === 'admin'
                                    ? 'Switch to User'
                                    : 'Promote to Admin'}
                                </span>
                              </button>

                              <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setResetTarget(u);
                                  setNewPassword('');
                                  setResetError('');
                                }}
                              >
                                <KeyRound size={14} />
                                <span>Set / Reset password</span>
                              </button>

                              <button
                                type="button"
                                className="dropdown-item danger"
                                onClick={() => handleDeleteUser(u)}
                              >
                                <Trash2 size={14} />
                                <span>Delete user</span>
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {addModalOpen && (
        <AddUserModal
          onUserCreated={() => {
            loadUsers();
            onPeopleChanged();
          }}
          onClose={() => setAddModalOpen(false)}
        />
      )}

      {resetTarget && (
        <div className="modal-backdrop" onClick={() => setResetTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                Set Password for {resetTarget.name}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setResetTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleResetPasswordSubmit}>
              <div className="form-field">
                <label className="form-label">New Strong Password</label>
                <input
                  type="password"
                  className="form-input"
                  autoComplete="new-password"
                  placeholder="Min 8 chars, upper, lower, number & symbol"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              {resetError && <div className="auth-error-box">{resetError}</div>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-btn"
                  style={{ backgroundColor: '#f5821f' }}
                >
                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
