import React from 'react';
import {
  KanbanSquare,
  CheckSquare,
  Zap,
  BarChart3,
  History,
  Users,
  Star,
  ShieldAlert,
} from 'lucide-react';

const RAIL_ITEMS = [
  { id: 'workspace', label: 'Boards', icon: KanbanSquare },
  { id: 'mywork', label: 'My Work', icon: CheckSquare },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'automations', label: 'Automate', icon: Zap },
  { id: 'favorites', label: 'Starred', icon: Star },
];

export default function LeftRail({ activeSection, isAdmin, onSelectSection }) {
  return (
    <aside className="left-rail" style={{ justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`rail-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectSection(item.id)}
            >
              <div className="rail-icon-box">
                <Icon size={18} strokeWidth={1.8} />
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ADMIN-ONLY section at the bottom */}
      {isAdmin && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 5,
            paddingBottom: 6,
          }}
        >
          <div className="rail-admin-divider" />
          <span className="rail-admin-label">ADMIN</span>

          <button
            type="button"
            className={`rail-item ${activeSection === 'admin-users' ? 'admin-active' : ''}`}
            onClick={() => onSelectSection('admin-users')}
            title="Admin: Manage Users & Credentials"
          >
            <div className="rail-icon-box">
              <Users size={18} strokeWidth={1.8} />
            </div>
            <span>Users</span>
          </button>

          <button
            type="button"
            className={`rail-item ${activeSection === 'activity' ? 'admin-active' : ''}`}
            onClick={() => onSelectSection('activity')}
            title="Admin: Permanent Audit Log"
          >
            <div className="rail-icon-box">
              <ShieldAlert size={18} strokeWidth={1.8} />
            </div>
            <span>Audit log</span>
          </button>
        </div>
      )}
    </aside>
  );
}
