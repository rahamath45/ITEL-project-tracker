import React, { useState } from 'react';
import { X, Cpu, Layers, LayoutTemplate } from 'lucide-react';
import { GROUP_COLORS } from '../../utils/constants';

const PROJECT_TEMPLATES = [
  {
    id: 'hardware',
    label: 'Hardware & EV',
    icon: Cpu,
    groups: ['BATTERY', 'SOFTWARE', 'ELECTRONICS', 'MOTOR', 'TRACKS'],
  },
  {
    id: 'sprint',
    label: 'Software Sprint',
    icon: Layers,
    groups: ['Backlog', 'In Progress', 'Code Review', 'Shipped'],
  },
  {
    id: 'blank',
    label: 'Custom Blank',
    icon: LayoutTemplate,
    groups: ['Phase 1', 'Phase 2'],
  },
];

const ACCENT_COLORS = ['#2563eb', '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#e11d48'];

export default function NewProjectModal({ onCreate, onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('hardware');
  const [accentColor, setAccentColor] = useState('#2563eb');
  const [groupsText, setGroupsText] = useState(
    'BATTERY, SOFTWARE, ELECTRONICS, MOTOR, TRACKS'
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSelectTemplate = (tpl) => {
    setSelectedTemplate(tpl.id);
    setGroupsText(tpl.groups.join(', '));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const parsedGroups = groupsText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean)
        .map((title, idx) => ({
          title,
          color: GROUP_COLORS[idx % GROUP_COLORS.length],
        }));

      await onCreate({
        name: name.trim(),
        description: description.trim(),
        accent_color: accentColor,
        groups: parsedGroups,
      });
      onClose();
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
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Create New Project</h3>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Set up a new board with custom groups and PostgreSQL persistence
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label">Project Template</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {PROJECT_TEMPLATES.map((tpl) => {
                const Icon = tpl.icon;
                const active = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    style={{
                      border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                      background: active ? '#eff6ff' : '#ffffff',
                      borderRadius: 8,
                      padding: '10px 8px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: active ? '#2563eb' : '#334155',
                    }}
                  >
                    <Icon size={17} />
                    <span>{tpl.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Project Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. HASHTIC Gen-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label">Description (optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. EV powertrain & embedded systems board"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Groups (comma-separated)</label>
            <input
              type="text"
              className="form-input"
              value={groupsText}
              onChange={(e) => setGroupsText(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Project Accent Color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: c,
                    outline: accentColor === c ? '2px solid #0f172a' : 'none',
                    outlineOffset: 2,
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-btn"
              disabled={submitting || !name.trim()}
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
