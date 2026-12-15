import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  MoreHorizontal,
  Trash2,
  Pencil,
} from 'lucide-react';
import { GROUP_COLORS, getStatusColor } from '../../utils/constants';
import { highlightMatch } from '../../utils/highlight';
import ItemRow from './ItemRow';

export default function GroupSection({
  group,
  columns,
  searchQuery = '',
  selectedItemIds,
  onToggleSelectItem,
  onToggleSelectGroup,
  activePopover,
  onUpdateGroup,
  onDeleteGroup,
  onCreateItem,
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
  const [titleValue, setTitleValue] = useState(group.title);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [localCollapsed, setLocalCollapsed] = useState(false);
  const menuRef = useRef(null);

  const isVirtual = Boolean(group.isVirtual);
  const isCollapsed = isVirtual ? localCollapsed : group.is_collapsed;

  useEffect(() => {
    if (!menuOpen) return;
    const onMouseDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onMouseDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onMouseDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [menuOpen]);

  const baseVisibleColumns = columns.filter((c) => !c.is_hidden);
  const commentsCol = { id: '__comments__', type: 'comments', title: 'Comments', width: 220 };
  const dateIdx = baseVisibleColumns.findIndex((c) => c.type === 'date' && c.title === 'Date');
  const visibleColumns = [...baseVisibleColumns];
  if (dateIdx >= 0) {
    visibleColumns.splice(dateIdx + 1, 0, commentsCol);
  } else {
    visibleColumns.push(commentsCol);
  }
  const items = group.items || [];
  const itemCountLabel =
    items.length === 0
      ? 'No Items'
      : items.length === 1
      ? '1 Item'
      : `${items.length} Items`;

  const allSelectedInGroup =
    items.length > 0 && items.every((it) => selectedItemIds.includes(it.id));

  const commitGroupTitle = () => {
    setEditingTitle(false);
    if (titleValue.trim() && titleValue.trim() !== group.title) {
      onUpdateGroup(group.id, { title: titleValue.trim() });
    }
  };

  const handleAddKeyDown = async (e) => {
    if (e.key === 'Enter' && newItemTitle.trim()) {
      const title = newItemTitle.trim();
      setNewItemTitle('');
      await onCreateItem(group.id, title);
    }
  };

  const handleAddBlur = async () => {
    if (newItemTitle.trim()) {
      const title = newItemTitle.trim();
      setNewItemTitle('');
      await onCreateItem(group.id, title);
    }
  };

  const renderStatusSummaryBar = () => {
    if (items.length === 0) {
      return <div className="summary-status-bar" style={{ background: 'transparent' }} />;
    }
    const counts = new Map();
    for (const it of items) {
      const key = it.status || '';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const segments = Array.from(counts.entries());
    return (
      <div className="summary-status-bar">
        {segments.map(([statusVal, cnt]) => (
          <div
            key={statusVal || 'empty'}
            title={`${statusVal || 'Empty'}: ${cnt}`}
            style={{
              width: `${(cnt / items.length) * 100}%`,
              backgroundColor: getStatusColor(statusVal),
              height: '100%',
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <section
      className="group-section"
      style={{ '--group-color': group.color || '#579bfc' }}
    >
      {/* Group Header */}
      <div className="group-header-row">
        <button
          type="button"
          className="group-collapse-btn"
          style={{ color: group.color }}
          onClick={() =>
            isVirtual
              ? setLocalCollapsed((prev) => !prev)
              : onUpdateGroup(group.id, { is_collapsed: !group.is_collapsed })
          }
          title={isCollapsed ? 'Expand group' : 'Collapse group'}
        >
          {isCollapsed ? (
            <ChevronRight size={17} />
          ) : (
            <ChevronDown size={17} />
          )}
        </button>

        {editingTitle && !isVirtual ? (
          <input
            className="group-title-input"
            style={{ color: group.color }}
            value={titleValue}
            autoFocus
            onChange={(e) => setTitleValue(e.target.value)}
            onBlur={commitGroupTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitGroupTitle();
              if (e.key === 'Escape') setEditingTitle(false);
            }}
          />
        ) : (
          <span
            className="group-title-text"
            style={{ color: group.color, cursor: isVirtual ? 'default' : 'pointer' }}
            onClick={() => {
              if (!isVirtual) {
                setTitleValue(group.title);
                setEditingTitle(true);
              }
            }}
            title={isVirtual ? undefined : 'Click to rename group'}
          >
            {highlightMatch(group.title, searchQuery)}
          </span>
        )}

        <span className="group-item-count">{itemCountLabel}</span>

        {!isVirtual && (
          <div style={{ position: 'relative' }} ref={menuRef}>
          <button
            type="button"
            className="icon-btn group-menu-trigger"
            style={{ width: 24, height: 24 }}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <MoreHorizontal size={15} />
          </button>

          {menuOpen && (
            <div className="dropdown-menu" style={{ top: 28, left: 0 }}>
              <button
                className="dropdown-item"
                onClick={() => {
                  setTitleValue(group.title);
                  setEditingTitle(true);
                  setMenuOpen(false);
                }}
              >
                <Pencil size={14} />
                <span>Rename group</span>
              </button>

              <div style={{ padding: '6px 10px' }}>
                <div style={{ fontSize: 11.5, color: '#676879', marginBottom: 6 }}>
                  Group color
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {GROUP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: '50%',
                        backgroundColor: c,
                        border: group.color === c ? '2px solid #323338' : 'none',
                      }}
                      onClick={() => {
                        onUpdateGroup(group.id, { color: c });
                        setMenuOpen(false);
                      }}
                    />
                  ))}
                </div>
              </div>

              <button
                className="dropdown-item danger"
                onClick={() => {
                  onDeleteGroup(group.id);
                  setMenuOpen(false);
                }}
              >
                <Trash2 size={14} />
                <span>Delete group</span>
              </button>
            </div>
          )}
          </div>
        )}
      </div>

      {/* Group Table */}
      {!isCollapsed && (
        <div className="monday-table-wrapper">
          <table className="monday-table">
            <colgroup>
              <col style={{ width: 38 }} />
              <col style={{ width: 340 }} />
              {visibleColumns.map((col) => (
                <col key={col.id} style={{ width: col.width || 130 }} />
              ))}
              <col style={{ width: 44 }} />
            </colgroup>

            <thead>
              <tr className="table-header-row">
                <th>
                  <input
                    type="checkbox"
                    className="monday-checkbox"
                    checked={allSelectedInGroup}
                    onChange={() =>
                      onToggleSelectGroup(
                        items.map((it) => it.id),
                        !allSelectedInGroup
                      )
                    }
                  />
                </th>
                <th className="item-col-header">Item</th>
                {visibleColumns.map((col) => (
                  <th key={col.id}>{col.title}</th>
                ))}
                <th className="add-col-header">
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 24, height: 24 }}
                    title="Add column"
                    onClick={(e) =>
                      onOpenAddColumn(e.currentTarget.getBoundingClientRect())
                    }
                  >
                    <Plus size={16} />
                  </button>
                </th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  groupColor={group.color || '#579bfc'}
                  visibleColumns={visibleColumns}
                  searchQuery={searchQuery}
                  isSelected={selectedItemIds.includes(item.id)}
                  onToggleSelect={onToggleSelectItem}
                  activePopover={activePopover}
                  onUpdateItem={onUpdateItem}
                  onDeleteItem={onDeleteItem}
                  onCreateSubitem={onCreateSubitem}
                  onUpdateSubitem={onUpdateSubitem}
                  onDeleteSubitem={onDeleteSubitem}
                  onOpenPopover={onOpenPopover}
                  onOpenUpdates={onOpenUpdates}
                  onOpenAddColumn={onOpenAddColumn}
                />
              ))}

              {/* + Add item inline row (only on native groups) */}
              {!isVirtual && (
                <tr className="add-item-row">
                  <td>
                    <input type="checkbox" className="monday-checkbox" disabled />
                  </td>
                  <td colSpan={visibleColumns.length + 2} style={{ paddingLeft: 26 }}>
                    <input
                      type="text"
                      className="inline-add-input"
                      placeholder="+ Add item"
                      value={newItemTitle}
                      onChange={(e) => setNewItemTitle(e.target.value)}
                      onKeyDown={handleAddKeyDown}
                      onBlur={handleAddBlur}
                    />
                  </td>
                </tr>
              )}

              {/* Summary Footer Row matching Screenshot 1 */}
              <tr className="group-summary-row">
                <td className="summary-empty-cell" />
                <td className="summary-empty-cell" />
                {visibleColumns.map((col) => {
                  const isStatusCol = col.type === 'status' && col.title === 'Status';
                  return (
                    <td
                      key={col.id}
                      className="summary-bordered"
                      style={{
                        borderBottomLeftRadius:
                          visibleColumns[0]?.id === col.id ? 6 : 0,
                        borderBottomRightRadius:
                          visibleColumns[visibleColumns.length - 1]?.id === col.id
                            ? 6
                            : 0,
                      }}
                    >
                      {isStatusCol ? renderStatusSummaryBar() : null}
                    </td>
                  );
                })}
                <td className="summary-empty-cell" />
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
