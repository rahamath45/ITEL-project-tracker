import React, { useState } from 'react';
import { X, Trash2 } from 'lucide-react';

export default function InvitePersonModal({
  people,
  onInvite,
  onDeletePerson,
  onClose,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Member');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await onInvite({
        name: name.trim() || email.trim().split('@')[0],
        email: email.trim(),
        role: role.trim() || 'Member',
      });
      setName('');
      setEmail('');
      setRole('Member');
    } catch (err) {
      setError(err.message || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>
            Workspace Members ({people.length})
          </h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ marginBottom: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-field">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Karthik"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="form-field">
              <label className="form-label">Role</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Developer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Email address</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="email"
                className="form-input"
                placeholder="member@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                className="primary-btn"
                disabled={submitting}
                style={{ whiteSpace: 'nowrap' }}
              >
                {submitting ? 'Inviting...' : 'Invite'}
              </button>
            </div>
          </div>
          {error && <div style={{ color: '#df2f4a', fontSize: 12.5 }}>{error}</div>}
        </form>

        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
          Current Members
        </div>
        <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {people.map((p) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                borderRadius: 6,
                background: '#f5f6f8',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  className="avatar-circle"
                  style={{
                    width: 28,
                    height: 28,
                    fontSize: 12,
                    backgroundColor: p.avatar_color,
                  }}
                >
                  {p.initials}
                </span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{p.name}</span>
                    {p.is_registered && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: '#059669',
                          background: '#dcfce7',
                          padding: '1px 6px',
                          borderRadius: 999,
                        }}
                      >
                        Registered
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#676879' }}>
                    {p.email} · {p.role}
                  </div>
                </div>
              </div>
              {people.length > 1 && (
                <button
                  className="icon-btn"
                  onClick={() => onDeletePerson(p.id)}
                  title="Remove member"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
