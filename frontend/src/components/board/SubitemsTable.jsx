import React, { useState } from 'react';
import { Plus, User, Trash2, MessageSquarePlus } from 'lucide-react';
import { formatBoardDate, getStatusPillStyle } from '../../utils/constants';
import { highlightMatch } from '../../utils/highlight';

export default function SubitemsTable({
  item,
  groupColor,
  searchQuery = '',
  activePopover,
  onCreateSubitem,
  onUpdateSubitem,
  onDeleteSubitem,
  onOpenPopover,
  onOpenAddColumn,
}) {
  const [newSubTitle, setNewSubTitle] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [commentText, setCommentText] = useState('');

  const handleAddKeyDown = async (e) => {
    if (e.key === 'Enter' && newSubTitle.trim()) {
      const title = newSubTitle.trim();
      setNewSubTitle('');
      await onCreateSubitem(item.id, title);
    }
  };

  const handleAddBlur = async () => {
    if (newSubTitle.trim()) {
      const title = newSubTitle.trim();
      setNewSubTitle('');
      await onCreateSubitem(item.id, title);
    }
  };

  const commitRename = (sub) => {
    setEditingId(null);
    if (editingText.trim() && editingText.trim() !== sub.title) {
      onUpdateSubitem(sub.id, { title: editingText.trim() });
    }
  };

  const commitComment = (sub) => {
    setEditingCommentId(null);
    const prevComment = (sub.custom_values && sub.custom_values.comment) || '';
    const nextComment = commentText.trim();
    if (nextComment !== prevComment) {
      onUpdateSubitem(sub.id, {
        custom_values: {
          ...(sub.custom_values || {}),
          comment: nextComment,
        },
      });
    }
  };

  return (
    <tr className="subitems-container-row">
      <td colSpan={99} style={{ '--group-color': groupColor }}>
        <div className="subitems-tree-wrap">
          <table className="subitems-table">
            <colgroup>
              <col style={{ width: 36 }} />
              <col style={{ width: 250 }} />
              <col style={{ width: 100 }} />
              <col style={{ width: 130 }} />
              <col style={{ width: 130 }} />
              <col style={{ width: 200 }} />
              <col style={{ width: 44 }} />
            </colgroup>
            <thead>
              <tr className="subitems-header-row">
                <th>
                  <input type="checkbox" className="monday-checkbox" disabled />
                </th>
                <th>Subitem</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Date</th>
                <th>Comments</th>
                <th style={{ textAlign: 'left', paddingLeft: 10, borderRight: 'none' }}>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 24, height: 24 }}
                    title="Add column"
                    onClick={(e) => onOpenAddColumn(e.currentTarget.getBoundingClientRect())}
                  >
                    <Plus size={15} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {(item.subitems || []).map((sub) => {
                const isOwnerOpen =
                  activePopover?.type === 'subitem-owner' &&
                  activePopover?.targetId === sub.id;

                return (
                  <tr key={sub.id} className="subitem-row">
                    <td>
                      <input type="checkbox" className="monday-checkbox" />
                    </td>
                    <td>
                      <div className="item-name-cell" style={{ height: 34 }}>
                        {editingId === sub.id ? (
                          <input
                            className="inline-title-input"
                            style={{ height: 24 }}
                            value={editingText}
                            autoFocus
                            onChange={(e) => setEditingText(e.target.value)}
                            onBlur={() => commitRename(sub)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(sub);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                          />
                        ) : (
                          <span
                            className="inline-title-text"
                            onClick={() => {
                              setEditingId(sub.id);
                              setEditingText(sub.title);
                            }}
                          >
                            {highlightMatch(sub.title, searchQuery)}
                          </span>
                        )}
                        <button
                          type="button"
                          className="row-delete-btn"
                          title="Delete subitem"
                          onClick={() => onDeleteSubitem(sub.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>

                    {/* Owner cell */}
                    <td>
                      <div
                        className={`cell-clickable ${isOwnerOpen ? 'active-cell' : ''}`}
                        onClick={(e) =>
                          onOpenPopover({
                            type: 'subitem-owner',
                            targetId: sub.id,
                            itemId: item.id,
                            selectedIds: (sub.owners || []).map((o) => o.id),
                            anchorRect: e.currentTarget.getBoundingClientRect(),
                          })
                        }
                      >
                        {sub.owners && sub.owners.length > 0 ? (
                          <div className="person-avatars-stack">
                            {sub.owners.slice(0, 3).map((owner) => (
                              <span
                                key={owner.id}
                                className="avatar-circle"
                                title={owner.name}
                                style={{
                                  width: 24,
                                  height: 24,
                                  fontSize: 10.5,
                                  backgroundColor: owner.avatar_color,
                                }}
                              >
                                {owner.initials}
                              </span>
                            ))}
                            {sub.owners.length > 3 && (
                              <span
                                className="avatar-circle"
                                style={{
                                  width: 24,
                                  height: 24,
                                  fontSize: 10,
                                  backgroundColor: '#676879',
                                }}
                              >
                                +{sub.owners.length - 3}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="person-empty-circle">
                            <User size={13} />
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status cell */}
                    <td>
                      {(() => {
                        const pill = getStatusPillStyle(sub.status);
                        return (
                          <div
                            className="cell-clickable"
                            onClick={(e) =>
                              onOpenPopover({
                                type: 'subitem-status',
                                targetId: sub.id,
                                currentValue: sub.status || '',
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
                              <span
                                className="status-pill-dot"
                                style={{ backgroundColor: pill.dot }}
                              />
                              <span>{sub.status || 'Set status'}</span>
                            </span>
                          </div>
                        );
                      })()}
                    </td>

                    {/* Date cell */}
                    <td>
                      <div
                        className="cell-clickable"
                        onClick={(e) =>
                          onOpenPopover({
                            type: 'subitem-date',
                            targetId: sub.id,
                            currentValue: sub.due_date || '',
                            anchorRect: e.currentTarget.getBoundingClientRect(),
                          })
                        }
                      >
                        <span className="date-cell-text">
                          {formatBoardDate(sub.due_date)}
                        </span>
                      </div>
                    </td>

                    {/* Comments cell */}
                    <td>
                      <div
                        className="cell-clickable comments-cell-btn"
                        onClick={() => {
                          if (editingCommentId !== sub.id) {
                            setEditingCommentId(sub.id);
                            setCommentText((sub.custom_values && sub.custom_values.comment) || '');
                          }
                        }}
                      >
                        {editingCommentId === sub.id ? (
                          <input
                            type="text"
                            className="inline-title-input"
                            style={{ height: 26, fontSize: 12.5 }}
                            placeholder="Write a comment..."
                            value={commentText}
                            autoFocus
                            onChange={(e) => setCommentText(e.target.value)}
                            onBlur={() => commitComment(sub)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitComment(sub);
                              if (e.key === 'Escape') setEditingCommentId(null);
                            }}
                          />
                        ) : sub.custom_values?.comment ? (
                          <span className="comments-cell-preview" title={sub.custom_values.comment}>
                            {highlightMatch(sub.custom_values.comment, searchQuery)}
                          </span>
                        ) : (
                          <span className="comments-cell-empty">
                            <MessageSquarePlus size={13} />
                            <span>Add comment</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td style={{ borderRight: 'none' }} />
                  </tr>
                );
              })}

              {/* + Add subitem row */}
              <tr className="add-subitem-row">
                <td>
                  <input type="checkbox" className="monday-checkbox" disabled />
                </td>
                <td colSpan={6} style={{ paddingLeft: 4 }}>
                  <input
                    type="text"
                    className="inline-add-input"
                    placeholder="+ Add subitem"
                    value={newSubTitle}
                    onChange={(e) => setNewSubTitle(e.target.value)}
                    onKeyDown={handleAddKeyDown}
                    onBlur={handleAddBlur}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </td>
    </tr>
  );
}
