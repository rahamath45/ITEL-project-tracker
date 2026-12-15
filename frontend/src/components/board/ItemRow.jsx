import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  MessageCirclePlus,
  MessageCircle,
  MessageSquarePlus,
  User,
  Trash2,
} from 'lucide-react';
import {
  formatBoardDate,
  getStatusPillStyle,
  getPriorityPillStyle,
} from '../../utils/constants';
import { highlightMatch } from '../../utils/highlight';
import SubitemsTable from './SubitemsTable';

export default function ItemRow({
  item,
  groupColor,
  visibleColumns,
  searchQuery = '',
  isSelected,
  onToggleSelect,
  activePopover,
  onUpdateItem,
  onDeleteItem,
  onCreateSubitem,
  onUpdateSubitem,
  onDeleteSubitem,
  onOpenPopover,
  onOpenUpdates,
  onOpenAddColumn,
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(item.title);
  const [editingComment, setEditingComment] = useState(false);
  const [commentValue, setCommentValue] = useState('');
  const [editingCustomColId, setEditingCustomColId] = useState(null);
  const [customInputValue, setCustomInputValue] = useState('');

  const isRowHighlighted =
    activePopover?.type === 'item-person' && activePopover?.targetId === item.id;

  const commitTitle = () => {
    setEditingTitle(false);
    if (titleValue.trim() && titleValue.trim() !== item.title) {
      onUpdateItem(item.id, { title: titleValue.trim() });
    }
  };

  const commitCustomValue = (colId) => {
    setEditingCustomColId(null);
    const nextCustom = {
      ...(item.custom_values || {}),
      [colId]: customInputValue,
    };
    onUpdateItem(item.id, { custom_values: nextCustom });
  };

  const commitComment = () => {
    setEditingComment(false);
    const prevComment = (item.custom_values && item.custom_values.comment) || '';
    const nextComment = commentValue.trim();
    if (nextComment !== prevComment) {
      onUpdateItem(item.id, {
        custom_values: {
          ...(item.custom_values || {}),
          comment: nextComment,
        },
      });
    }
  };

  const renderColumnCell = (col) => {
    if (col.type === 'person') {
      const isCellActive =
        activePopover?.type === 'item-person' && activePopover?.targetId === item.id;

      return (
        <td key={col.id}>
          <div
            className={`cell-clickable ${isCellActive ? 'active-cell' : ''}`}
            onClick={(e) =>
              onOpenPopover({
                type: 'item-person',
                targetId: item.id,
                selectedIds: (item.assignees || []).map((a) => a.id),
                anchorRect: e.currentTarget.getBoundingClientRect(),
              })
            }
          >
            {item.assignees && item.assignees.length > 0 ? (
              <div className="person-avatars-stack">
                {item.assignees.slice(0, 3).map((person) => (
                  <span
                    key={person.id}
                    className="avatar-circle"
                    title={person.name}
                    style={{
                      width: 26,
                      height: 26,
                      fontSize: 11,
                      backgroundColor: person.avatar_color,
                    }}
                  >
                    {person.initials}
                  </span>
                ))}
                {item.assignees.length > 3 && (
                  <span
                    className="avatar-circle"
                    style={{
                      width: 26,
                      height: 26,
                      fontSize: 10.5,
                      backgroundColor: '#676879',
                    }}
                  >
                    +{item.assignees.length - 3}
                  </span>
                )}
              </div>
            ) : (
              <span className="person-empty-circle">
                <User size={14} />
              </span>
            )}
          </div>
        </td>
      );
    }

    if (col.type === 'status' && col.title === 'Status') {
      const pill = getStatusPillStyle(item.status);
      return (
        <td key={col.id}>
          <div
            className="cell-clickable"
            onClick={(e) =>
              onOpenPopover({
                type: 'item-status',
                targetId: item.id,
                currentValue: item.status || '',
                anchorRect: e.currentTarget.getBoundingClientRect(),
              })
            }
          >
            <span
              className="status-pill-badge"
              style={{
                backgroundColor: pill.bg,
                color: pill.color,
                borderColor: pill.border,
              }}
            >
              <span className="status-pill-dot" style={{ backgroundColor: pill.dot }} />
              <span>{item.status || 'Set status'}</span>
            </span>
          </div>
        </td>
      );
    }

    if (col.type === 'date' && col.title === 'Date') {
      return (
        <td key={col.id}>
          <div
            className="cell-clickable"
            onClick={(e) =>
              onOpenPopover({
                type: 'item-date',
                targetId: item.id,
                currentValue: item.due_date || '',
                anchorRect: e.currentTarget.getBoundingClientRect(),
              })
            }
          >
            <span className="date-cell-text">{formatBoardDate(item.due_date)}</span>
          </div>
        </td>
      );
    }

    if (col.type === 'comments') {
      const savedComment = (item.custom_values && item.custom_values.comment) || '';
      return (
        <td key={col.id}>
          <div
            className="cell-clickable comments-cell-btn"
            onClick={() => {
              if (!editingComment) {
                setCommentValue(savedComment);
                setEditingComment(true);
              }
            }}
          >
            {editingComment ? (
              <input
                type="text"
                className="inline-title-input"
                style={{ height: 26, fontSize: 12.5 }}
                placeholder="Write a comment..."
                value={commentValue}
                autoFocus
                onChange={(e) => setCommentValue(e.target.value)}
                onBlur={commitComment}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitComment();
                  if (e.key === 'Escape') setEditingComment(false);
                }}
              />
            ) : savedComment ? (
              <span className="comments-cell-preview" title={savedComment}>
                {highlightMatch(savedComment, searchQuery)}
              </span>
            ) : (
              <span className="comments-cell-empty">
                <MessageSquarePlus size={13} />
                <span>Add comment</span>
              </span>
            )}
          </div>
        </td>
      );
    }

    // Custom added columns
    const val = item.custom_values?.[col.id] || '';
    if (col.type === 'status' || col.type === 'priority') {
      const pill =
        col.type === 'priority' ? getPriorityPillStyle(val) : getStatusPillStyle(val);
      return (
        <td key={col.id}>
          <div
            className="cell-clickable"
            onClick={(e) =>
              onOpenPopover({
                type: 'item-custom-status',
                targetId: item.id,
                columnId: col.id,
                variant: col.type,
                currentValue: val,
                currentCustomValues: item.custom_values || {},
                anchorRect: e.currentTarget.getBoundingClientRect(),
              })
            }
          >
            <span
              className="status-pill-badge"
              style={{
                backgroundColor: pill.bg,
                color: pill.color,
                borderColor: pill.border,
              }}
            >
              <span className="status-pill-dot" style={{ backgroundColor: pill.dot }} />
              <span>{val || 'Select'}</span>
            </span>
          </div>
        </td>
      );
    }

    if (col.type === 'date') {
      return (
        <td key={col.id}>
          <div
            className="cell-clickable"
            onClick={(e) =>
              onOpenPopover({
                type: 'item-custom-date',
                targetId: item.id,
                columnId: col.id,
                currentValue: val,
                currentCustomValues: item.custom_values || {},
                anchorRect: e.currentTarget.getBoundingClientRect(),
              })
            }
          >
            <span className="date-cell-text">{formatBoardDate(val)}</span>
          </div>
        </td>
      );
    }

    return (
      <td key={col.id}>
        <div
          className="cell-clickable"
          style={{ padding: '0 8px' }}
          onClick={() => {
            setEditingCustomColId(col.id);
            setCustomInputValue(val);
          }}
        >
          {editingCustomColId === col.id ? (
            <input
              type={col.type === 'numbers' ? 'number' : 'text'}
              className="inline-title-input"
              value={customInputValue}
              autoFocus
              onChange={(e) => setCustomInputValue(e.target.value)}
              onBlur={() => commitCustomValue(col.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCustomValue(col.id);
                if (e.key === 'Escape') setEditingCustomColId(null);
              }}
            />
          ) : (
            <span style={{ fontSize: 13, color: val ? '#323338' : '#c3c6d4' }}>
              {val || '-'}
            </span>
          )}
        </div>
      </td>
    );
  };

  return (
    <>
      <tr
        className={`item-row ${isRowHighlighted ? 'row-active-highlight' : ''}`}
        style={{ '--group-color': groupColor }}
      >
        <td>
          <input
            type="checkbox"
            className="monday-checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(item.id)}
          />
        </td>

        {/* Item Title + Expand + Updates Bubble */}
        <td>
          <div className="item-name-cell">
            <div className="item-name-left">
              <button
                type="button"
                className="expand-subitems-btn"
                title={item.is_expanded ? 'Collapse subitems' : 'Expand subitems'}
                onClick={() =>
                  onUpdateItem(item.id, { is_expanded: !item.is_expanded })
                }
              >
                {item.is_expanded ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>

              {editingTitle ? (
                <input
                  className="inline-title-input"
                  value={titleValue}
                  autoFocus
                  onChange={(e) => setTitleValue(e.target.value)}
                  onBlur={commitTitle}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTitle();
                    if (e.key === 'Escape') setEditingTitle(false);
                  }}
                />
              ) : (
                <span
                  className="inline-title-text"
                  onClick={() => {
                    setTitleValue(item.title);
                    setEditingTitle(true);
                  }}
                >
                  {highlightMatch(item.title, searchQuery)}
                </span>
              )}

              {item.subitems && item.subitems.length > 0 && (
                <span className="subitem-count-pill" title="Subitems count">
                  {item.subitems.length}
                </span>
              )}
            </div>

            <div className="item-row-actions">
              <button
                type="button"
                className="row-delete-btn"
                title="Delete item"
                onClick={() => onDeleteItem(item.id)}
              >
                <Trash2 size={14} />
              </button>

              <button
                type="button"
                className="updates-bubble-btn"
                title="Open Updates, Activity & Files"
                onClick={() => onOpenUpdates(item)}
              >
                {item.updates_count > 0 ? (
                  <>
                    <MessageCircle size={17} color="#2563eb" />
                    <span className="updates-count-badge">{item.updates_count}</span>
                  </>
                ) : (
                  <MessageCirclePlus size={17} strokeWidth={1.6} />
                )}
              </button>
            </div>
          </div>
        </td>

        {visibleColumns.map(renderColumnCell)}

        <td className="add-col-spacer" />
      </tr>

      {item.is_expanded && (
        <SubitemsTable
          item={item}
          groupColor={groupColor}
          searchQuery={searchQuery}
          activePopover={activePopover}
          onCreateSubitem={onCreateSubitem}
          onUpdateSubitem={onUpdateSubitem}
          onDeleteSubitem={onDeleteSubitem}
          onOpenPopover={onOpenPopover}
          onOpenAddColumn={onOpenAddColumn}
        />
      )}
    </>
  );
}
