import React, { useState, useEffect, useRef } from 'react';
import {
  UserPlus,
  Bell,
  BellOff,
  Sparkles,
  Check,
  X,
} from 'lucide-react';

export default function PersonPicker({
  anchorRect,
  people,
  selectedIds = [],
  isAdmin = false,
  onChangeAssignees,
  onInvitePerson,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [muted, setMuted] = useState(false);
  const [inviteMode, setInviteMode] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');
  const [inviteError, setInviteError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const cardRef = useRef(null);

  useEffect(() => {
    const onMouseDown = (e) => {
      if (cardRef.current && !cardRef.current.contains(e.target)) {
        onClose();
      }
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

  const top = Math.max(
    12,
    Math.min((anchorRect?.bottom || 200) + 4, window.innerHeight - 440)
  );
  const left = Math.min(
    Math.max((anchorRect?.left || 200) - 90, 12),
    window.innerWidth - 326
  );

  const filteredPeople = people.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.role || '').toLowerCase().includes(q)
    );
  });

  const togglePerson = (personId) => {
    const exists = selectedIds.includes(personId);
    const next = exists
      ? selectedIds.filter((id) => id !== personId)
      : [...selectedIds, personId];
    onChangeAssignees(next);
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setInviteError('');
    if (!inviteEmail.trim()) {
      setInviteError('Please enter an email address');
      return;
    }
    setSubmitting(true);
    try {
      const created = await onInvitePerson({
        name: inviteName.trim() || inviteEmail.trim().split('@')[0],
        email: inviteEmail.trim(),
        role: inviteRole.trim() || 'Member',
      });
      if (created?.id) {
        onChangeAssignees([...selectedIds, created.id]);
      }
      setInviteMode(false);
      setInviteName('');
      setInviteEmail('');
    } catch (err) {
      setInviteError(err.message || 'Could not add person');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoAssign = () => {
    if (people.length > 0 && selectedIds.length === 0) {
      onChangeAssignees([people[0].id]);
    }
    onClose();
  };

  return (
    <div
      ref={cardRef}
      className="popover-card person-picker-popover"
      style={{ top, left, maxHeight: 'calc(100vh - 24px)', overflowY: 'auto' }}
    >
      {selectedIds.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            marginBottom: 10,
          }}
        >
          {people
            .filter((p) => selectedIds.includes(p.id))
            .map((p) => (
              <span
                key={p.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#e5f4ff',
                  borderRadius: 999,
                  padding: '2px 8px 2px 3px',
                  fontSize: 12.5,
                }}
              >
                <span
                  className="avatar-circle"
                  style={{
                    width: 20,
                    height: 20,
                    fontSize: 10,
                    backgroundColor: p.avatar_color,
                  }}
                >
                  {p.initials}
                </span>
                <span>{p.name}</span>
                <button
                  type="button"
                  onClick={() => togglePerson(p.id)}
                  style={{ display: 'inline-flex', color: '#676879' }}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
        </div>
      )}

      <input
        type="text"
        className="person-search-input"
        placeholder="Search names, roles or teams"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
      />

      <div className="person-section-label">Suggested people</div>

      <div style={{ maxHeight: 150, overflowY: 'auto', marginBottom: 6 }}>
        {filteredPeople.length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#676879', padding: '6px 4px' }}>
            No matching people
          </div>
        ) : (
          filteredPeople.map((person) => {
            const isSelected = selectedIds.includes(person.id);
            return (
              <button
                key={person.id}
                type="button"
                className={`person-option-row ${isSelected ? 'selected' : ''}`}
                onClick={() => togglePerson(person.id)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    className="avatar-circle"
                    style={{
                      width: 26,
                      height: 26,
                      fontSize: 12,
                      backgroundColor: person.avatar_color,
                    }}
                  >
                    {person.initials}
                  </span>
                  <span>
                    <span style={{ fontWeight: 500 }}>{person.name}</span>
                    {person.role && person.role !== 'Member' && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 11,
                          color: '#676879',
                        }}
                      >
                        {person.role}
                      </span>
                    )}
                  </span>
                </span>
                {isSelected && <Check size={15} color="#0073ea" />}
              </button>
            );
          })
        )}
      </div>

      {isAdmin &&
        (!inviteMode ? (
          <button
            type="button"
            className="person-option-row"
            onClick={() => setInviteMode(true)}
            style={{ marginTop: 2 }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserPlus size={15} color="#323338" />
              <span>Invite a new member by email</span>
            </span>
          </button>
        ) : (
          <form
            onSubmit={handleInviteSubmit}
            style={{
              background: '#f5f6f8',
              padding: 10,
              borderRadius: 6,
              marginTop: 6,
            }}
          >
            <input
              type="text"
              className="form-input"
              style={{ height: 30, marginBottom: 6, fontSize: 12.5 }}
              placeholder="Full name (e.g. Karthik)"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              autoFocus
            />
            <input
              type="email"
              className="form-input"
              style={{ height: 30, marginBottom: 6, fontSize: 12.5 }}
              placeholder="Email address"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
            <input
              type="text"
              className="form-input"
              style={{ height: 30, marginBottom: 8, fontSize: 12.5 }}
              placeholder="Role (e.g. Hardware Engineer)"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            />
            {inviteError && (
              <div style={{ color: '#df2f4a', fontSize: 11.5, marginBottom: 6 }}>
                {inviteError}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button
                type="button"
                className="secondary-btn"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => setInviteMode(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="primary-btn"
                style={{ padding: '4px 10px', fontSize: 12 }}
                disabled={submitting}
              >
                {submitting ? 'Adding...' : 'Add & Assign'}
              </button>
            </div>
          </form>
        ))}

      <div className="person-notify-banner">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {muted ? <BellOff size={14} /> : <Bell size={14} />}
          <span>{muted ? 'Notifications muted' : 'Assignees will be notified'}</span>
        </span>
        <button
          type="button"
          className="mute-pill-btn"
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
      </div>

      <button
        type="button"
        className="auto-assign-btn"
        onClick={handleAutoAssign}
      >
        <Sparkles size={14} color="#0073ea" />
        <span>Auto-assign people</span>
      </button>
    </div>
  );
}
