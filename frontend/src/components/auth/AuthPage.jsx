import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  User,
  Briefcase,
  Eye,
  EyeOff,
  ArrowRight,
  Users,
  Layers,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';
import { api } from '../../api/client';
import ItelLogo from '../layout/ItelLogo';

function getPasswordChecks(pw) {
  return [
    { id: 'len', label: 'At least 8 characters', ok: pw.length >= 8 },
    { id: 'upper', label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(pw) },
    { id: 'lower', label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(pw) },
    { id: 'num', label: 'One number (0-9)', ok: /[0-9]/.test(pw) },
    { id: 'special', label: 'One special character (!@#$%)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export default function AuthPage({ onAuthSuccess }) {
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' | 'register' (only when needsAdminSetup)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getSetupStatus()
      .then((res) => {
        if (res?.needsAdminSetup) {
          setNeedsAdminSetup(true);
          setMode('register');
        }
      })
      .catch(() => {});
  }, []);

  const passwordChecks = getPasswordChecks(password);
  const passedCount = passwordChecks.filter((c) => c.ok).length;
  const isStrongPassword = passedCount === passwordChecks.length;

  const strengthLabel =
    passedCount <= 2 ? 'Weak' : passedCount <= 4 ? 'Medium' : 'Strong';
  const strengthColor =
    passedCount <= 2 ? '#ef4444' : passedCount <= 4 ? '#f59e0b' : '#10b981';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name');
        return;
      }
      if (!isStrongPassword) {
        setError('Please enter a strong password meeting all requirements below.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    }

    setSubmitting(true);
    try {
      const data =
        mode === 'register'
          ? await api.register({
              name: name.trim(),
              email: email.trim(),
              role: role.trim() || 'Admin',
              password,
            })
          : await api.login({
              email: email.trim(),
              password,
            });
      onAuthSuccess(data);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      {/* Left Hero Panel */}
      <div className="auth-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 40 }}>
            <ItelLogo variant="dark" showTagline height={34} />
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.2)', paddingLeft: 14 }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#ffffff' }}>
                iTEL Project Tracker
              </div>
              <div style={{ fontSize: 12, color: '#f5821f', fontWeight: 600 }}>
                Team & Milestone OS
              </div>
            </div>
          </div>

          <h1 className="auth-hero-title">
            Plan, assign, and ship every hardware & software milestone.
          </h1>
          <p className="auth-hero-subtitle">
            Role-based workspace for Admins and Team Users. Admins provision
            accounts and audit trails; team members collaborate on boards,
            subitems, and updates.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Users size={18} color="#f5821f" />
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: 14 }}>
                  Admin-Managed Access Control
                </div>
                <div style={{ fontSize: 12.5, color: '#94a3b8', marginTop: 2 }}>
                  Admins create User & Admin credentials in PostgreSQL and control sign-in access.
                </div>
              </div>
            </div>

            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Layers size={18} color="#818cf8" />
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: 14 }}>
                  Multi-Group Workstreams & Subitems
                </div>
                <div style={{ fontSize: 12.5, color: '#94a3b8', marginTop: 2 }}>
                  Manage BATTERY, SOFTWARE, ELECTRONICS, MOTOR, and custom project boards.
                </div>
              </div>
            </div>

            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <ShieldCheck size={18} color="#34d399" />
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: 14 }}>
                  Immutable Audit & Activity Log
                </div>
                <div style={{ fontSize: 12.5, color: '#94a3b8', marginTop: 2 }}>
                  Every task edit, deletion, and user action is permanently preserved in PostgreSQL.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#94a3b8' }}>
          iTEL Foundation · iTEL Project Tracker
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="auth-form-panel">
        <div className="auth-card">
          {needsAdminSetup && (
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`auth-tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                Setup First Admin
              </button>
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#0f172a' }}>
              {mode === 'login' ? 'Welcome back' : 'Initialize Admin Account'}
            </h2>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
              {mode === 'login'
                ? 'Sign in with the account your admin gave you.'
                : 'No Admin exists yet. Create the first Admin account to manage users.'}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <div className="form-field">
                  <label className="form-label">Full Name</label>
                  <div className="auth-input-wrap">
                    <User size={15} className="auth-input-icon" />
                    <input
                      type="text"
                      className="form-input auth-input"
                      placeholder="e.g. Nisha"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Job Title / Team</label>
                  <div className="auth-input-wrap">
                    <Briefcase size={15} className="auth-input-icon" />
                    <input
                      type="text"
                      className="form-input auth-input"
                      placeholder="e.g. Workspace Admin"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-field">
              <label className="form-label">Email Address</label>
              <div className="auth-input-wrap">
                <Mail size={15} className="auth-input-icon" />
                <input
                  type="email"
                  className="form-input auth-input"
                  placeholder="name@itelfoundation.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus={mode === 'login'}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Password</label>
              <div className="auth-input-wrap">
                <Lock size={15} className="auth-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input auth-input"
                  style={{ paddingRight: 36 }}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={
                    mode === 'register'
                      ? 'Create a strong unique password'
                      : 'Enter password'
                  }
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

              {mode === 'register' && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '10px 12px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11.5,
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ color: '#475569', fontWeight: 600 }}>
                      Use a strong unique password
                    </span>
                    <span style={{ color: strengthColor, fontWeight: 700 }}>
                      {password ? strengthLabel : 'Required'}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 5,
                      borderRadius: 999,
                      background: '#e2e8f0',
                      overflow: 'hidden',
                      marginBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        width: `${(passedCount / passwordChecks.length) * 100}%`,
                        height: '100%',
                        backgroundColor: strengthColor,
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {passwordChecks.map((chk) => (
                      <div
                        key={chk.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 11.5,
                          color: chk.ok ? '#059669' : '#64748b',
                        }}
                      >
                        {chk.ok ? <Check size={12} /> : <X size={12} color="#94a3b8" />}
                        <span>{chk.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {mode === 'register' && (
              <div className="form-field">
                <label className="form-label">Confirm Password</label>
                <div className="auth-input-wrap">
                  <Lock size={15} className="auth-input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-input auth-input"
                    autoComplete="new-password"
                    placeholder="Re-enter strong password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {error && <div className="auth-error-box">{error}</div>}

            <button
              type="submit"
              className="primary-btn"
              disabled={submitting}
              style={{
                width: '100%',
                height: 40,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: 14,
                marginTop: 6,
                backgroundColor: '#f5821f',
              }}
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign in'
                  : 'Create Admin Account'}
              </span>
              <ArrowRight size={16} />
            </button>
          </form>

          {!needsAdminSetup && (
            <div
              style={{
                marginTop: 18,
                paddingTop: 14,
                borderTop: '1px solid #e2e8f0',
                fontSize: 12.5,
                color: '#64748b',
                textAlign: 'center',
              }}
            >
              Need an account? Ask your <strong>Admin</strong> to create your
              email and password in the Admin panel.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
