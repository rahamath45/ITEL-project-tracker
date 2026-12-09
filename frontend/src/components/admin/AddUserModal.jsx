import React, { useState } from 'react';
import { X, Eye, EyeOff, Check } from 'lucide-react';
import { api } from '../../api/client';

export default function AddUserModal({ onUserCreated, onClose }) {
  const [accountRole, setAccountRole] = useState('user'); // 'user' | 'admin'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [canSignIn, setCanSignIn] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Uppercase (A-Z) & Lowercase (a-z)', ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: 'Number (0-9) & Symbol (!@#$%)', ok: /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password) },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim()) {
      setError('Name and Email are required');
      return;
    }
    if (!checks.every((c) => c.ok)) {
      setError('Password must satisfy all strong password rules.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.adminCreateUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role: jobRole.trim() || (accountRole === 'admin' ? 'Admin' : 'Member'),
        account_role: accountRole,
        can_sign_in: canSignIn,
      });
      onUserCreated(created);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ width: 'min(520px, 94vw)' }} onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <h3 style={{ fontSize: 18, fontWeight: 700 }}>Add a user</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label">Role</label>
            <div className="role-segmented-control">
              <button
                type="button"
                className={`role-seg-btn ${accountRole === 'user' ? 'active' : ''}`}
                onClick={() => setAccountRole('user')}
              >
                User
              </button>
              <button
                type="button"
                className={`role-seg-btn ${accountRole === 'admin' ? 'active' : ''}`}
                onClick={() => setAccountRole('admin')}
              >
                Admin
              </button>
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>
              {accountRole === 'admin'
                ? 'Admins see everything and can manage projects, add or remove users (including other admins), and read the permanent audit log.'
                : 'Users sign in with the email and password you give them to view and work on the project tracker dashboard.'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-field">
              <label className="form-label">
                Name <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Karthik"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">
                Email <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="email"
                className="form-input"
                placeholder="user@itelfoundation.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Team / Department Title (optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder={accountRole === 'admin' ? 'e.g. Engineering Lead' : 'e.g. Battery Engineer'}
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">
              Password <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 6 }}>
              Strong password required. Share these login credentials with them securely.
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingRight: 36 }}
                autoComplete="new-password"
                placeholder="e.g. Karthik@2026"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword((s) => !s)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {checks.map((c) => (
                <div
                  key={c.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11.5,
                    color: c.ok ? '#059669' : '#64748b',
                  }}
                >
                  <Check size={12} color={c.ok ? '#059669' : '#cbd5e1'} />
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 0 4px',
              marginBottom: 12,
            }}
          >
            <button
              type="button"
              role="switch"
              aria-checked={canSignIn}
              onClick={() => setCanSignIn((prev) => !prev)}
              className={`toggle-switch ${canSignIn ? 'on' : ''}`}
            >
              <span className="toggle-thumb" />
            </button>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>Can sign in</div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                Turn off to pause this account&apos;s access without deleting it.
              </div>
            </div>
          </div>

          {error && <div className="auth-error-box">{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-btn"
              disabled={submitting}
              style={{ backgroundColor: '#f5821f' }}
            >
              {submitting
                ? 'Creating...'
                : accountRole === 'admin'
                ? 'Add admin'
                : 'Add user'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
