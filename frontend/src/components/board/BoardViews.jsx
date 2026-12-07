import React from 'react';
import { STATUS_OPTIONS, formatBoardDate } from '../../utils/constants';

export default function BoardViews({ groups, onUpdateItem }) {
  const allItems = [];
  for (const grp of groups) {
    for (const item of grp.items || []) {
      allItems.push({ ...item, groupTitle: grp.title, groupColor: grp.color });
    }
  }

  return (
    <div className="kanban-board">
      {STATUS_OPTIONS.map((statusOpt) => {
        const cards = allItems.filter(
          (it) => (it.status || '') === statusOpt.value
        );
        return (
          <div key={statusOpt.value || 'empty'} className="kanban-column">
            <div
              className="kanban-col-header"
              style={{ backgroundColor: statusOpt.color }}
            >
              <span>{statusOpt.displayLabel || statusOpt.label}</span>
              <span style={{ fontSize: 12, opacity: 0.9 }}>{cards.length}</span>
            </div>

            <div className="kanban-cards">
              {cards.length === 0 ? (
                <div style={{ fontSize: 12.5, color: '#676879', padding: 8 }}>
                  No items
                </div>
              ) : (
                cards.map((card) => (
                  <div key={card.id} className="kanban-card">
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: card.groupColor,
                        marginBottom: 4,
                      }}
                    >
                      {card.groupTitle}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 10 }}>
                      {card.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div className="person-avatars-stack">
                        {(card.assignees || []).map((a) => (
                          <span
                            key={a.id}
                            className="avatar-circle"
                            style={{
                              width: 24,
                              height: 24,
                              fontSize: 10,
                              backgroundColor: a.avatar_color,
                            }}
                            title={a.name}
                          >
                            {a.initials}
                          </span>
                        ))}
                      </div>
                      <span style={{ fontSize: 12, color: '#676879' }}>
                        {formatBoardDate(card.due_date)}
                      </span>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <select
                        className="form-input"
                        style={{ height: 28, fontSize: 12 }}
                        value={card.status || ''}
                        onChange={(e) =>
                          onUpdateItem(card.id, { status: e.target.value })
                        }
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value || 'empty'} value={opt.value}>
                            {opt.displayLabel || opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
