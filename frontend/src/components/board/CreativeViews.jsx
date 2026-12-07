import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  Clock,
  Zap,
  Plus,
  User,
  BarChart3,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { api } from '../../api/client';
import { STATUS_OPTIONS, getStatusColor, formatBoardDate } from '../../utils/constants';

export function MyWorkView({ groups, people, currentUser, onUpdateItem }) {
  const [selectedPersonId, setSelectedPersonId] = useState(currentUser?.id || null);

  const allItems = [];
  for (const grp of groups) {
    for (const item of grp.items || []) {
      const assignedIds = (item.assignees || []).map((a) => a.id);
      if (!selectedPersonId || assignedIds.includes(selectedPersonId)) {
        allItems.push({ ...item, groupTitle: grp.title, groupColor: grp.color });
      }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          padding: '14px 18px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>My Work Focus Queue</h3>
          <div style={{ fontSize: 12.5, color: '#64748b' }}>
            Filter tasks assigned across every group in this project
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={!selectedPersonId ? 'primary-btn' : 'secondary-btn'}
            style={{ padding: '6px 12px', fontSize: 12.5 }}
            onClick={() => setSelectedPersonId(null)}
          >
            Everyone
          </button>
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              className={selectedPersonId === p.id ? 'primary-btn' : 'secondary-btn'}
              style={{
                padding: '5px 12px',
                fontSize: 12.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              onClick={() => setSelectedPersonId(p.id)}
            >
              <span
                className="avatar-circle"
                style={{
                  width: 18,
                  height: 18,
                  fontSize: 9.5,
                  backgroundColor: p.avatar_color,
                }}
              >
                {p.initials}
              </span>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      {allItems.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            borderRadius: 12,
            border: '1px dashed #cbd5e1',
            padding: 40,
            textAlign: 'center',
            color: '#64748b',
          }}
        >
          <User size={28} color="#94a3b8" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 600 }}>No assigned tasks for this filter</div>
          <div style={{ fontSize: 12.5, marginTop: 4 }}>
            Assign a person on any item in Workstreams to see it here.
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
          {allItems.map((item) => (
            <div
              key={item.id}
              style={{
                background: '#ffffff',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                borderTop: `4px solid ${item.groupColor}`,
                padding: 16,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: item.groupColor,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  {item.groupTitle}
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  {formatBoardDate(item.due_date) || 'No due date'}
                </span>
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
                {item.title}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  {(item.subitems || []).length} subitems
                </span>
                <select
                  className="form-input"
                  style={{
                    width: 140,
                    height: 30,
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#fff',
                    backgroundColor: getStatusColor(item.status),
                    border: 'none',
                  }}
                  value={item.status || ''}
                  onChange={(e) => onUpdateItem(item.id, { status: e.target.value })}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option
                      key={opt.value || 'empty'}
                      value={opt.value}
                      style={{ color: '#0f172a', background: '#fff' }}
                    >
                      {opt.displayLabel || opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function InsightsView({ groups, people }) {
  const allItems = groups.flatMap((g) => g.items || []);
  const totalItems = allItems.length;
  const totalSubitems = allItems.reduce((acc, it) => acc + (it.subitems?.length || 0), 0);

  const statusBreakdown = STATUS_OPTIONS.map((opt) => {
    const count = allItems.filter((it) => (it.status || '') === opt.value).length;
    return { ...opt, count };
  });

  const maxGroupCount = Math.max(1, ...groups.map((g) => g.items?.length || 0));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, paddingTop: 8 }}>
      {/* Status Distribution */}
      <div className="insight-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <BarChart3 size={18} color="#2563eb" />
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Status Breakdown ({totalItems} items)</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {statusBreakdown.map((st) => {
            const pct = totalItems ? Math.round((st.count / totalItems) * 100) : 0;
            return (
              <div key={st.value || 'empty'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{st.displayLabel || st.label}</span>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>
                    {st.count} ({pct}%)
                  </span>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      backgroundColor: st.color,
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Group Workload */}
      <div className="insight-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Clock size={18} color="#8b5cf6" />
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Group Workload ({groups.length} groups)</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {groups.map((grp) => {
            const cnt = grp.items?.length || 0;
            const pct = Math.round((cnt / maxGroupCount) * 100);
            return (
              <div key={grp.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, color: grp.color }}>{grp.title}</span>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>{cnt} items</span>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      backgroundColor: grp.color,
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Team Load */}
      <div className="insight-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <CheckCircle2 size={18} color="#10b981" />
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Team Allocation ({totalSubitems} subitems)</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {people.map((p) => {
            const assignedCount = allItems.filter((it) =>
              (it.assignees || []).some((a) => a.id === p.id)
            ).length;
            return (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  background: '#f8fafc',
                  borderRadius: 8,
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
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{p.role}</div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#2563eb',
                    background: '#eff6ff',
                    padding: '3px 10px',
                    borderRadius: 999,
                  }}
                >
                  {assignedCount} tasks
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AutomateView({ project }) {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [triggerText, setTriggerText] = useState('When Person is assigned');
  const [actionText, setActionText] = useState('Send workspace notification');

  const loadRules = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAutomations(project?.id);
      setRules(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [project?.id]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const addRule = async (e) => {
    e.preventDefault();
    if (!triggerText.trim() || !actionText.trim()) return;
    try {
      const created = await api.createAutomation({
        project_id: project?.id,
        trigger_text: triggerText.trim(),
        action_text: actionText.trim(),
      });
      setRules((prev) => [...prev, created]);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleRule = async (rule) => {
    try {
      const updated = await api.updateAutomation(rule.id, { enabled: !rule.enabled });
      setRules((prev) => prev.map((x) => (x.id === rule.id ? updated : x)));
    } catch (err) {
      console.error(err);
    }
  };

  const removeRule = async (ruleId) => {
    try {
      await api.deleteAutomation(ruleId);
      setRules((prev) => prev.filter((x) => x.id !== ruleId));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ maxWidth: 820, paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="insight-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Zap size={18} color="#f59e0b" />
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>Workflow Automations</h3>
        </div>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 14 }}>
          Create trigger-action rules saved in PostgreSQL for {project?.name || 'your board'}.
        </p>

        <form onSubmit={addRule} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: 200 }}
            value={triggerText}
            onChange={(e) => setTriggerText(e.target.value)}
            placeholder="Trigger (e.g. When Status changes...)"
          />
          <input
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: 200 }}
            value={actionText}
            onChange={(e) => setActionText(e.target.value)}
            placeholder="Action (e.g. Notify owner)"
          />
          <button
            type="submit"
            className="primary-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={14} />
            <span>Add Rule</span>
          </button>
        </form>
      </div>

      {loading ? (
        <div style={{ color: '#64748b', padding: 12 }}>Loading automation rules...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rules.map((r) => (
            <div
              key={r.id}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: '#eff6ff',
                    color: '#2563eb',
                    fontWeight: 600,
                    fontSize: 12.5,
                    padding: '4px 10px',
                    borderRadius: 6,
                  }}
                >
                  {r.trigger_text}
                </span>
                <ArrowRight size={14} color="#94a3b8" />
                <span style={{ fontSize: 13.5, fontWeight: 500 }}>{r.action_text}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => toggleRule(r)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    background: r.enabled ? '#dcfce7' : '#f1f5f9',
                    color: r.enabled ? '#15803d' : '#64748b',
                  }}
                >
                  {r.enabled ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  title="Delete automation rule"
                  onClick={() => removeRule(r.id)}
                >
                  <Trash2 size={14} color="#64748b" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
