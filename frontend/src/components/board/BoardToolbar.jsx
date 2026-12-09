import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Search,
  UserCircle2,
  Filter,
  ArrowUpDown,
  EyeOff,
  Layers,
  MoreHorizontal,
  X,
  Plus,
} from 'lucide-react';
import { STATUS_OPTIONS } from '../../utils/constants';

export default function BoardToolbar({
  people,
  columns,
  searchQuery,
  onSearchChange,
  personFilterId,
  onPersonFilterChange,
  statusFilter,
  onStatusFilterChange,
  sortBy,
  onSortChange,
  groupBy,
  onGroupByChange,
  showEmptyGroups,
  onShowEmptyGroupsChange,
  allCollapsed,
  onToggleCollapseAll,
  onQuickAddItem,
  onAddGroup,
  onToggleHideColumn,
  onOpenNewProject,
  onExportCsv,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // 'new' | 'person' | 'filter' | 'sort' | 'hide' | 'groupby' | 'more'
  const [groupSubMenu, setGroupSubMenu] = useState(null); // 'groupby' | 'sortby'
  const activeMenuWrapRef = useRef(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e) => {
      if (activeMenuWrapRef.current && !activeMenuWrapRef.current.contains(e.target)) {
        setOpenMenu(null);
        setGroupSubMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setGroupSubMenu(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [openMenu]);

  const toggleMenu = (name) => {
    setGroupSubMenu(null);
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  return (
    <div className="board-toolbar">
      <div className="board-toolbar-left">
        {/* New item split button */}
        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'new' ? activeMenuWrapRef : null}
        >
          <div className="new-item-split">
            <button
              type="button"
              className="new-item-main-btn"
              onClick={onQuickAddItem}
            >
              New item
            </button>
            <button
              type="button"
              className="new-item-caret-btn"
              onClick={() => toggleMenu('new')}
            >
              <ChevronDown size={14} />
            </button>
          </div>
          {openMenu === 'new' && (
            <div className="dropdown-menu" style={{ top: 38, left: 0 }}>
              <button
                className="dropdown-item"
                onClick={() => {
                  onQuickAddItem();
                  setOpenMenu(null);
                }}
              >
                <Plus size={14} />
                <span>New item</span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onAddGroup();
                  setOpenMenu(null);
                }}
              >
                <Plus size={14} />
                <span>New group of items</span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onOpenNewProject();
                  setOpenMenu(null);
                }}
              >
                <Plus size={14} />
                <span>New project board</span>
              </button>
            </div>
          )}
        </div>

        {/* Search */}
        {searchOpen || searchQuery ? (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={14}
              color="#0073ea"
              style={{ position: 'absolute', left: 9, pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="toolbar-search-input"
              placeholder="Search items..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              autoFocus
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
              }}
              style={{
                position: 'absolute',
                right: 6,
                color: '#676879',
                display: 'inline-flex',
              }}
            >
              <X size={13} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={15} />
            <span>Search</span>
          </button>
        )}

        {/* Person filter */}
        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'person' ? activeMenuWrapRef : null}
        >
          <button
            type="button"
            className={`toolbar-btn ${personFilterId ? 'filtered' : ''}`}
            onClick={() => toggleMenu('person')}
          >
            <UserCircle2 size={15} />
            <span>
              {personFilterId
                ? people.find((p) => p.id === personFilterId)?.name || 'Person'
                : 'Person'}
            </span>
          </button>
          {openMenu === 'person' && (
            <div className="dropdown-menu" style={{ top: 36, left: 0 }}>
              <button
                className="dropdown-item"
                onClick={() => {
                  onPersonFilterChange(null);
                  setOpenMenu(null);
                }}
              >
                All people
              </button>
              {people.map((p) => (
                <button
                  key={p.id}
                  className="dropdown-item"
                  onClick={() => {
                    onPersonFilterChange(p.id);
                    setOpenMenu(null);
                  }}
                >
                  <span
                    className="avatar-circle"
                    style={{
                      width: 20,
                      height: 20,
                      fontSize: 10,
                      backgroundColor: p.avatar_color,
                    }}
                  >
                    {p.initials}
                  </span>
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status Filter */}
        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'filter' ? activeMenuWrapRef : null}
        >
          <button
            type="button"
            className={`toolbar-btn ${statusFilter !== null ? 'filtered' : ''}`}
            onClick={() => toggleMenu('filter')}
          >
            <Filter size={14} />
            <span>{statusFilter !== null ? statusFilter || 'Empty' : 'Filter'}</span>
            <ChevronDown size={13} />
          </button>
          {openMenu === 'filter' && (
            <div className="dropdown-menu" style={{ top: 36, left: 0 }}>
              <button
                className="dropdown-item"
                onClick={() => {
                  onStatusFilterChange(null);
                  setOpenMenu(null);
                }}
              >
                Clear filter
              </button>
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value || 'empty'}
                  className="dropdown-item"
                  onClick={() => {
                    onStatusFilterChange(opt.value);
                    setOpenMenu(null);
                  }}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      backgroundColor: opt.color,
                      display: 'inline-block',
                    }}
                  />
                  <span>{opt.displayLabel || opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sort */}
        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'sort' ? activeMenuWrapRef : null}
        >
          <button
            type="button"
            className={`toolbar-btn ${sortBy !== 'default' ? 'filtered' : ''}`}
            onClick={() => toggleMenu('sort')}
          >
            <ArrowUpDown size={14} />
            <span>Sort</span>
          </button>
          {openMenu === 'sort' && (
            <div className="dropdown-menu" style={{ top: 36, left: 0 }}>
              {[
                { id: 'default', label: 'Default order' },
                { id: 'title_asc', label: 'Item name (A-Z)' },
                { id: 'title_desc', label: 'Item name (Z-A)' },
                { id: 'status', label: 'Status' },
                { id: 'date', label: 'Due date' },
              ].map((s) => (
                <button
                  key={s.id}
                  className="dropdown-item"
                  style={{ fontWeight: sortBy === s.id ? 600 : 400 }}
                  onClick={() => {
                    onSortChange(s.id);
                    setOpenMenu(null);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Hide columns */}
        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'hide' ? activeMenuWrapRef : null}
        >
          <button
            type="button"
            className={`toolbar-btn ${columns.some((c) => c.is_hidden) ? 'filtered' : ''}`}
            onClick={() => toggleMenu('hide')}
          >
            <EyeOff size={14} />
            <span>Hide</span>
          </button>
          {openMenu === 'hide' && (
            <div className="dropdown-menu" style={{ top: 36, left: 0 }}>
              <div style={{ padding: '4px 8px', fontSize: 11.5, color: '#676879' }}>
                Toggle columns
              </div>
              {columns.map((col) => (
                <label
                  key={col.id}
                  className="dropdown-item"
                  style={{ cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={!col.is_hidden}
                    onChange={() => onToggleHideColumn(col.id, !col.is_hidden)}
                  />
                  <span>{col.title}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Group by popover matching Monday's "Group items by" */}
        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'groupby' ? activeMenuWrapRef : null}
        >
          <button
            type="button"
            className={`toolbar-btn ${groupBy !== 'group' ? 'filtered' : ''}`}
            onClick={() => toggleMenu('groupby')}
          >
            <Layers size={14} />
            <span>
              {groupBy === 'group'
                ? 'Group by'
                : `Group by: ${groupBy.charAt(0).toUpperCase() + groupBy.slice(1)}`}
            </span>
          </button>
          {openMenu === 'groupby' && (
            <div
              className="dropdown-menu"
              style={{
                top: 38,
                left: 0,
                width: 380,
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>
                  Group items by
                </span>
                <button
                  type="button"
                  style={{
                    fontSize: 12.5,
                    color: '#2563eb',
                    fontWeight: 600,
                    padding: '2px 6px',
                    borderRadius: 4,
                  }}
                  onClick={() => {
                    onGroupByChange('group');
                    onSortChange('default');
                    onShowEmptyGroupsChange(true);
                  }}
                >
                  Clear
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <div style={{ position: 'relative' }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: '#64748b',
                      marginBottom: 4,
                    }}
                  >
                    Group by
                  </div>
                  <button
                    type="button"
                    className="form-input"
                    style={{
                      height: 34,
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#fff',
                    }}
                    onClick={() =>
                      setGroupSubMenu((s) => (s === 'groupby' ? null : 'groupby'))
                    }
                  >
                    <span>
                      {groupBy === 'group'
                        ? 'Group (Default)'
                        : groupBy.charAt(0).toUpperCase() + groupBy.slice(1)}
                    </span>
                    <ChevronDown size={14} color="#64748b" />
                  </button>
                  {groupSubMenu === 'groupby' && (
                    <div className="dropdown-menu" style={{ top: 60, left: 0, width: '100%' }}>
                      {[
                        { id: 'group', label: 'Group (Default)' },
                        { id: 'status', label: 'Status' },
                        { id: 'person', label: 'Person' },
                        { id: 'date', label: 'Date' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className="dropdown-item"
                          style={{
                            fontWeight: groupBy === opt.id ? 600 : 400,
                            background: groupBy === opt.id ? '#eff6ff' : undefined,
                            color: groupBy === opt.id ? '#2563eb' : undefined,
                          }}
                          onClick={() => {
                            onGroupByChange(opt.id);
                            setGroupSubMenu(null);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ position: 'relative' }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: '#64748b',
                      marginBottom: 4,
                    }}
                  >
                    Sort by
                  </div>
                  <button
                    type="button"
                    className="form-input"
                    style={{
                      height: 34,
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#fff',
                    }}
                    onClick={() =>
                      setGroupSubMenu((s) => (s === 'sortby' ? null : 'sortby'))
                    }
                  >
                    <span
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {sortBy === 'default'
                        ? 'Select sorting option'
                        : sortBy === 'title_asc'
                        ? 'Item name (A-Z)'
                        : sortBy === 'title_desc'
                        ? 'Item name (Z-A)'
                        : sortBy === 'status'
                        ? 'Status'
                        : 'Due date'}
                    </span>
                    <ChevronDown size={14} color="#64748b" />
                  </button>
                  {groupSubMenu === 'sortby' && (
                    <div className="dropdown-menu" style={{ top: 60, left: 0, width: '100%' }}>
                      {[
                        { id: 'default', label: 'Default order' },
                        { id: 'title_asc', label: 'Item name (A-Z)' },
                        { id: 'title_desc', label: 'Item name (Z-A)' },
                        { id: 'status', label: 'Status' },
                        { id: 'date', label: 'Due date' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className="dropdown-item"
                          style={{
                            fontWeight: sortBy === opt.id ? 600 : 400,
                            background: sortBy === opt.id ? '#eff6ff' : undefined,
                            color: sortBy === opt.id ? '#2563eb' : undefined,
                          }}
                          onClick={() => {
                            onSortChange(opt.id);
                            setGroupSubMenu(null);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 13,
                  color: '#334155',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  className="monday-checkbox"
                  checked={showEmptyGroups}
                  onChange={(e) => onShowEmptyGroupsChange(e.target.checked)}
                />
                <span>Show empty groups</span>
              </label>
            </div>
          )}
        </div>

        <div
          style={{ position: 'relative' }}
          ref={openMenu === 'more' ? activeMenuWrapRef : null}
        >
          <button
            type="button"
            className="icon-btn"
            style={{ width: 28, height: 28 }}
            title="More toolbar actions"
            onClick={() => toggleMenu('more')}
          >
            <MoreHorizontal size={16} />
          </button>
          {openMenu === 'more' && (
            <div className="dropdown-menu" style={{ top: 34, left: 0 }}>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  onSearchChange('');
                  onPersonFilterChange(null);
                  onStatusFilterChange(null);
                  onSortChange('default');
                  onGroupByChange('group');
                  onShowEmptyGroupsChange(true);
                  setSearchOpen(false);
                  setOpenMenu(null);
                }}
              >
                Clear all filters & grouping
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  onToggleCollapseAll();
                  setOpenMenu(null);
                }}
              >
                {allCollapsed ? 'Expand all groups' : 'Collapse all groups'}
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  onExportCsv();
                  setOpenMenu(null);
                }}
              >
                Export board CSV
              </button>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        className="icon-btn"
        style={{ width: 28, height: 28 }}
        title={allCollapsed ? 'Expand all groups' : 'Collapse all groups'}
        onClick={onToggleCollapseAll}
      >
        {allCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
      </button>
    </div>
  );
}
