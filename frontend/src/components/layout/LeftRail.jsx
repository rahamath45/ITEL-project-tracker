import React from 'react';
import {
  KanbanSquare,
  CheckSquare,
  Zap,
  BarChart3,
  History,
  Users,
  Star,
} from 'lucide-react';

const RAIL_ITEMS = [
  { id: 'workspace', label: 'Boards', icon: KanbanSquare },
  { id: 'mywork', label: 'My Work', icon: CheckSquare },
  { id: 'activity', label: 'Activity', icon: History },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'automations', label: 'Automate', icon: Zap },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'favorites', label: 'Starred', icon: Star },
];

export default function LeftRail({ activeSection, onSelectSection, onOpenInviteModal }) {
  return (
    <aside className="left-rail">
      {RAIL_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`rail-item ${isActive ? 'active' : ''}`}
            onClick={() => {
              if (item.id === 'team') {
                onOpenInviteModal();
              } else {
                onSelectSection(item.id);
              }
            }}
          >
            <div className="rail-icon-box">
              <Icon size={18} strokeWidth={1.8} />
            </div>
            <span>{item.label}</span>
          </button>
        );
      })}
    </aside>
  );
}
