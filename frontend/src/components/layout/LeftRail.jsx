import React from 'react';
import { KanbanSquare, Users, ShieldAlert } from 'lucide-react';

export default function LeftRail({ activeSection, isAdmin, onSelectSection }) {
  return (
    <aside className="left-rail" style={{ justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className={`rail-item ${activeSection === 'workspace' ? 'active' : ''}`}
          onClick={() => onSelectSection('workspace')}
        >
          <div className="rail-icon-box">
            <KanbanSquare size={18} strokeWidth={1.8} />
          </div>
          <span>Boards</span>
        </button>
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
