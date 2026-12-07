import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  Clock,
  Filter,
  UserCircle2,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../api/client';

function formatFullDateTime(iso) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function ActivityLogView({ project, people }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState('project'); // 'project' | 'all'
  const [actionFilter, setActionFilter] = useState('');
  const [personFilter, setPersonFilter] = useState('');
  const [searchText, setSearchText] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getActivityLogs({
        projectId: scope === 'project' ? project?.id : undefined,
        actorId: personFilter || undefined,
        action: actionFilter || undefined,
        q: searchText.trim() || undefined,
        limit: 500,
      });
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [scope, project?.id, personFilter, actionFilter, searchText]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const uniqueActions = Array.from(new Set(logs.map((l) => l.action)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 8 }}>
      {/* Retention Banner & Controls */}
      <div
        className="insight-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#059669" />
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Permanent Activity & Audit Log
            </h3>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#059669',
                background: '#dcfce7',
                padding: '2px 8px',
                borderRadius: 999,
              }}
            >
              Immutable · Never Deleted
            </span>
          </div>
          <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
            Every project, group, item, subitem, status, person assignment, update, and
            login is permanently archived in PostgreSQL.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 3, borderRadius: 8 }}>
            <button
              type="button"
              className={scope === 'project' ? 'primary-btn' : 'secondary-btn'}
              style={{
                padding: '5px 10px',
                fontSize: 12,
                border: 'none',
                background: scope === 'project' ? '#2563eb' : 'transparent',
                color: scope === 'project' ? '#fff' : '#475569',
              }}
              onClick={() => setScope('project')}
            >
              {project?.name || 'This Board'}
            </button>
            <button
              type="button"
              className={scope === 'all' ? 'primary-btn' : 'secondary-btn'}
              style={{
                padding: '5px 10px',
                fontSize: 12,
                border: 'none',
                background: scope === 'all' ? '#2563eb' : 'transparent',
                color: scope === 'all' ? '#fff' : '#475569',
              }}
              onClick={() => setScope('all')}
            >
              All Workspace
            </button>
          </div>

          <button
            type="button"
            className="secondary-btn"
            style={{ padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={fetchLogs}
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          background: '#ffffff',
          padding: '10px 14px',
          borderRadius: 10,
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search
            size={14}
            color="#94a3b8"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="form-input"
            style={{ height: 32, paddingLeft: 30, fontSize: 13 }}
            placeholder="Search activity by item, group, project, user, or detail..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Filter size={14} color="#2563eb" />
          <select
            className="form-input"
            style={{ height: 32, width: 170, fontSize: 12.5 }}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="">All Actions</option>
            {uniqueActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <UserCircle2 size={14} color="#64748b" />
          <select
            className="form-input"
            style={{ height: 32, width: 150, fontSize: 12.5 }}
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
          >
            <option value="">All People</option>
            {people.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Timeline Table */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {loading ? (
          <div style={{ padding: 28, color: '#64748b' }}>Loading permanent activity log...</div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748b' }}>
            No matching activity entries found.
          </div>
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
                <th style={{ padding: '10px 14px', width: 200 }}>Date & Time</th>
                <th style={{ padding: '10px 14px', width: 160 }}>Person</th>
                <th style={{ padding: '10px 14px', width: 160 }}>Action</th>
                <th style={{ padding: '10px 14px' }}>Target (Project / Group / Item)</th>
                <th style={{ padding: '10px 14px' }}>Change / Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  style={{ borderBottom: '1px solid #f1f5f9', fontSize: 13 }}
                >
                  <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={12} />
                      {formatFullDateTime(log.created_at)}
                    </span>
                  </td>

                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="avatar-circle"
                        style={{
                          width: 24,
                          height: 24,
                          fontSize: 10.5,
                          backgroundColor: log.actor_color || '#40389c',
                        }}
                      >
                        {log.actor_initials || 'S'}
                      </span>
                      <span style={{ fontWeight: 500 }}>{log.actor_name || 'System'}</span>
                    </div>
                  </td>

                  <td style={{ padding: '10px 14px' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#2563eb',
                        background: '#eff6ff',
                        padding: '2px 8px',
                        borderRadius: 999,
                      }}
                    >
                      {log.action}
                    </span>
                  </td>

                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>
                      {log.item_title || log.group_name || log.project_name || log.entity_type}
                      {log.subitem_title && (
                        <span style={{ color: '#2563eb', fontWeight: 500 }}>
                          {' '}
                          / {log.subitem_title}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {[log.project_name, log.group_name].filter(Boolean).join(' · ')}
                    </div>
                  </td>

                  <td style={{ padding: '10px 14px', color: '#334155' }}>
                    {log.old_value && log.new_value ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            background: '#f1f5f9',
                            padding: '1px 7px',
                            borderRadius: 4,
                            fontSize: 12,
                          }}
                        >
                          {log.old_value}
                        </span>
                        <ArrowRight size={12} color="#94a3b8" />
                        <span
                          style={{
                            background: '#e0f2fe',
                            color: '#0369a1',
                            fontWeight: 600,
                            padding: '1px 7px',
                            borderRadius: 4,
                            fontSize: 12,
                          }}
                        >
                          {log.new_value}
                        </span>
                      </span>
                    ) : (
                      <span>{log.details || log.new_value || '-'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
