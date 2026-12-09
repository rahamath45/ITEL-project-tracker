import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { api, getAuthToken, setAuthToken } from './api/client';
import { GROUP_COLORS, STATUS_OPTIONS, formatBoardDate } from './utils/constants';
import AuthPage from './components/auth/AuthPage';
import TopBar from './components/layout/TopBar';
import LeftRail from './components/layout/LeftRail';
import WorkspaceSidebar from './components/layout/WorkspaceSidebar';
import BoardHeader from './components/board/BoardHeader';
import BoardToolbar from './components/board/BoardToolbar';
import GroupSection from './components/board/GroupSection';
import BulkActionBar from './components/board/BulkActionBar';
import BoardViews from './components/board/BoardViews';
import { MyWorkView, InsightsView, AutomateView } from './components/board/CreativeViews';
import ActivityLogView from './components/board/ActivityLogView';
import AdminUsersView from './components/admin/AdminUsersView';
import PersonPicker from './components/popovers/PersonPicker';
import StatusPicker from './components/popovers/StatusPicker';
import DatePicker from './components/popovers/DatePicker';
import AddColumnPopover from './components/popovers/AddColumnPopover';
import ItemUpdatesDrawer from './components/popovers/ItemUpdatesDrawer';
import NewProjectModal from './components/popovers/NewProjectModal';
import InvitePersonModal from './components/popovers/InvitePersonModal';
import ChangePasswordModal from './components/popovers/ChangePasswordModal';

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [boardData, setBoardData] = useState(null);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Navigation & View state
  const [activeRailSection, setActiveRailSection] = useState('workspace');
  const [activeView, setActiveView] = useState('table');

  // Filter, Sort & Group By state
  const [searchQuery, setSearchQuery] = useState('');
  const [personFilterId, setPersonFilterId] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);
  const [sortBy, setSortBy] = useState('default');
  const [groupBy, setGroupBy] = useState('group'); // 'group' | 'status' | 'person' | 'date'
  const [showEmptyGroups, setShowEmptyGroups] = useState(true);
  const [selectedItemIds, setSelectedItemIds] = useState([]);

  // Inline New Group Creator state
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupTitle, setNewGroupTitle] = useState('');
  const [newGroupColor, setNewGroupColor] = useState(GROUP_COLORS[0]);

  // Active popovers / drawers / modals
  const [activePopover, setActivePopover] = useState(null);
  const [addColumnAnchor, setAddColumnAnchor] = useState(null);
  const [updatesDrawerItem, setUpdatesDrawerItem] = useState(null);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const loadBoard = useCallback(async (projectId) => {
    if (!projectId) return;
    try {
      const data = await api.getProjectBoard(projectId);
      setBoardData(data);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load board');
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [wsList, peopleList] = await Promise.all([
        api.getWorkspaces(),
        api.getPeople(),
      ]);
      const ws = wsList[0] || null;
      const projList = ws?.projects || [];
      setWorkspace(ws);
      setProjects(projList);
      setPeople(peopleList);

      const hashtic =
        projList.find((p) => p.name.toUpperCase() === 'HASHTIC') || projList[0];
      if (hashtic) {
        setActiveProjectId(hashtic.id);
        await loadBoard(hashtic.id);
      }
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Could not connect to backend/PostgreSQL');
    } finally {
      setLoading(false);
    }
  }, [loadBoard]);

  useEffect(() => {
    const onAuthExpired = () => {
      setAuthToken(null);
      setAuthUser(null);
      setBoardData(null);
      setActiveRailSection('workspace');
      setActiveView('table');
    };
    window.addEventListener('auth:expired', onAuthExpired);
    return () => window.removeEventListener('auth:expired', onAuthExpired);
  }, []);

  useEffect(() => {
    async function restoreSession() {
      const token = getAuthToken();
      if (!token) {
        setAuthChecked(true);
        setLoading(false);
        return;
      }
      try {
        const { user } = await api.getMe();
        setAuthUser(user);
        setAuthChecked(true);
        await loadInitialData();
      } catch {
        setAuthToken(null);
        setAuthUser(null);
        setAuthChecked(true);
        setLoading(false);
      }
    }
    restoreSession();
  }, [loadInitialData]);

  const handleAuthSuccess = async ({ token, user }) => {
    setAuthToken(token);
    setAuthUser(user);
    setActiveRailSection('workspace');
    setActiveView('table');
    await loadInitialData();
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setBoardData(null);
    setSelectedItemIds([]);
    setUpdatesDrawerItem(null);
    setActiveRailSection('workspace');
    setActiveView('table');
  };

  const handleSelectProject = async (projectId) => {
    setActiveProjectId(projectId);
    setSelectedItemIds([]);
    setSearchQuery('');
    setPersonFilterId(null);
    setStatusFilter(null);
    setAddingGroup(false);
    await loadBoard(projectId);
  };

  // Project CRUD
  const handleCreateProject = async (payload) => {
    const created = await api.createProject({
      ...payload,
      workspace_id: workspace?.id,
    });
    setProjects((prev) => [...prev, created]);
    await handleSelectProject(created.id);
  };

  const handleRenameProject = async (projectId, name) => {
    const updated = await api.updateProject(projectId, { name });
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
    if (boardData?.project?.id === projectId) {
      setBoardData((prev) => ({ ...prev, project: updated }));
    }
  };

  const handleToggleFavoriteProject = async (projectId, is_favorite) => {
    const updated = await api.updateProject(projectId, { is_favorite });
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
  };

  const handleDeleteProject = async (projectId) => {
    await api.deleteProject(projectId);
    const remaining = projects.filter((p) => p.id !== projectId);
    setProjects(remaining);
    if (activeProjectId === projectId && remaining.length > 0) {
      await handleSelectProject(remaining[0].id);
    }
  };

  const handleRenameWorkspace = async (wsId, name) => {
    const updated = await api.updateWorkspace(wsId, { name });
    setWorkspace((prev) => ({ ...prev, ...updated }));
  };

  const handleExportCsv = () => {
    if (!boardData?.project) return;
    const rows = [['Group', 'Item', 'Subitem', 'Person/Owner', 'Status', 'Date']];
    for (const grp of boardData.groups || []) {
      for (const item of grp.items || []) {
        const peopleNames = (item.assignees || []).map((a) => a.name).join('; ');
        rows.push([
          grp.title,
          item.title,
          '',
          peopleNames,
          item.status || '',
          item.due_date || '',
        ]);
        for (const sub of item.subitems || []) {
          const ownerNames = (sub.owners || []).map((o) => o.name).join('; ');
          rows.push([
            grp.title,
            item.title,
            sub.title,
            ownerNames,
            sub.status || '',
            sub.due_date || '',
          ]);
        }
      }
    }
    const csv = rows
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${boardData.project.name.replace(/\s+/g, '_')}_board.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Group CRUD
  const openInlineNewGroup = () => {
    const nextColorIdx = (boardData?.groups?.length || 0) % GROUP_COLORS.length;
    setNewGroupColor(GROUP_COLORS[nextColorIdx]);
    setNewGroupTitle('');
    setAddingGroup(true);
  };

  const handleAddGroup = async (title = 'New Group', color) => {
    if (!activeProjectId) return;
    await api.createGroup(activeProjectId, {
      title: title.trim() || 'New Group',
      color,
    });
    setAddingGroup(false);
    setNewGroupTitle('');
    await loadBoard(activeProjectId);
  };

  const handleUpdateGroup = async (groupId, payload) => {
    await api.updateGroup(groupId, payload);
    await loadBoard(activeProjectId);
  };

  const handleDeleteGroup = async (groupId) => {
    await api.deleteGroup(groupId);
    await loadBoard(activeProjectId);
  };

  const allCollapsed = useMemo(() => {
    if (!boardData?.groups?.length) return false;
    return boardData.groups.every((g) => g.is_collapsed);
  }, [boardData]);

  const handleToggleCollapseAll = async () => {
    if (!boardData?.groups?.length) return;
    const nextState = !allCollapsed;
    await Promise.all(
      boardData.groups.map((g) => api.updateGroup(g.id, { is_collapsed: nextState }))
    );
    await loadBoard(activeProjectId);
  };

  // Item CRUD
  const handleCreateItem = async (groupId, title) => {
    await api.createItem(groupId, { title });
    await loadBoard(activeProjectId);
  };

  const handleQuickAddItem = async () => {
    let targetGroupId = boardData?.groups?.[0]?.id;
    if (!targetGroupId && activeProjectId) {
      const grp = await api.createGroup(activeProjectId, { title: 'New Group' });
      targetGroupId = grp.id;
    }
    if (targetGroupId) {
      await api.createItem(targetGroupId, { title: 'New item' });
      await loadBoard(activeProjectId);
    }
  };

  const handleUpdateItem = async (itemId, payload) => {
    await api.updateItem(itemId, payload);
    await loadBoard(activeProjectId);
  };

  const handleDeleteItem = async (itemId) => {
    await api.deleteItem(itemId);
    setSelectedItemIds((prev) => prev.filter((id) => id !== itemId));
    await loadBoard(activeProjectId);
  };

  const handleBulkDelete = async () => {
    if (!selectedItemIds.length) return;
    await api.bulkDeleteItems(selectedItemIds);
    setSelectedItemIds([]);
    await loadBoard(activeProjectId);
  };

  const handleBulkSetStatus = async (statusVal) => {
    if (!selectedItemIds.length) return;
    await Promise.all(
      selectedItemIds.map((id) => api.updateItem(id, { status: statusVal }))
    );
    setSelectedItemIds([]);
    await loadBoard(activeProjectId);
  };

  const handleChangeItemAssignees = async (itemId, personIds) => {
    const updatedAssignees = await api.setItemAssignees(itemId, personIds);
    setActivePopover((prev) =>
      prev && prev.targetId === itemId ? { ...prev, selectedIds: personIds } : prev
    );
    setBoardData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        groups: prev.groups.map((g) => ({
          ...g,
          items: g.items.map((it) =>
            it.id === itemId ? { ...it, assignees: updatedAssignees } : it
          ),
        })),
      };
    });
  };

  // Subitem CRUD
  const handleCreateSubitem = async (itemId, title) => {
    await api.createSubitem(itemId, { title });
    await loadBoard(activeProjectId);
  };

  const handleUpdateSubitem = async (subitemId, payload) => {
    await api.updateSubitem(subitemId, payload);
    await loadBoard(activeProjectId);
  };

  const handleDeleteSubitem = async (subitemId) => {
    await api.deleteSubitem(subitemId);
    await loadBoard(activeProjectId);
  };

  const handleChangeSubitemOwners = async (subitemId, personIds) => {
    const updatedOwners = await api.setSubitemOwners(subitemId, personIds);
    setActivePopover((prev) =>
      prev && prev.targetId === subitemId ? { ...prev, selectedIds: personIds } : prev
    );
    setBoardData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        groups: prev.groups.map((g) => ({
          ...g,
          items: g.items.map((it) => ({
            ...it,
            subitems: (it.subitems || []).map((sub) =>
              sub.id === subitemId ? { ...sub, owners: updatedOwners } : sub
            ),
          })),
        })),
      };
    });
  };

  // Columns
  const handleAddColumn = async (payload) => {
    if (!activeProjectId) return;
    await api.createColumn(activeProjectId, payload);
    await loadBoard(activeProjectId);
  };

  const handleToggleHideColumn = async (columnId, is_hidden) => {
    await api.updateColumn(columnId, { is_hidden });
    await loadBoard(activeProjectId);
  };

  // People
  const handleInvitePerson = async (payload) => {
    const created = await api.createPerson(payload);
    setPeople((prev) => [...prev, created]);
    return created;
  };

  const handleDeletePerson = async (personId) => {
    await api.deletePerson(personId);
    setPeople((prev) => prev.filter((p) => p.id !== personId));
    await loadBoard(activeProjectId);
  };

  const processedGroups = useMemo(() => {
    if (!boardData?.groups) return [];
    const q = searchQuery.trim().toLowerCase();
    const hasFilter = Boolean(q || personFilterId || statusFilter !== null);

    const itemMatchesQuery = (item) => {
      if (!q) return true;
      if (item.title.toLowerCase().includes(q)) return true;
      if ((item.status || '').toLowerCase().includes(q)) return true;
      if (formatBoardDate(item.due_date).toLowerCase().includes(q)) return true;
      if ((item.assignees || []).some((a) => a.name.toLowerCase().includes(q))) return true;
      if (
        Object.values(item.custom_values || {}).some((v) =>
          String(v ?? '').toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (
        (item.subitems || []).some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            (s.status || '').toLowerCase().includes(q) ||
            formatBoardDate(s.due_date).toLowerCase().includes(q) ||
            (s.owners || []).some((o) => o.name.toLowerCase().includes(q))
        )
      ) {
        return true;
      }
      return false;
    };

    const filterAndSortItems = (list) => {
      let filtered = list.filter((item) => {
        if (!itemMatchesQuery(item)) return false;

        if (personFilterId) {
          const itemHasPerson = (item.assignees || []).some(
            (a) => a.id === personFilterId
          );
          const subHasPerson = (item.subitems || []).some((s) =>
            (s.owners || []).some((o) => o.id === personFilterId)
          );
          if (!itemHasPerson && !subHasPerson) return false;
        }

        if (statusFilter !== null) {
          if ((item.status || '') !== statusFilter) return false;
        }

        return true;
      });

      if (sortBy === 'title_asc') {
        filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
      } else if (sortBy === 'title_desc') {
        filtered = [...filtered].sort((a, b) => b.title.localeCompare(a.title));
      } else if (sortBy === 'status') {
        filtered = [...filtered].sort((a, b) =>
          (a.status || 'zzz').localeCompare(b.status || 'zzz')
        );
      } else if (sortBy === 'date') {
        filtered = [...filtered].sort((a, b) =>
          (a.due_date || '9999-99-99').localeCompare(b.due_date || '9999-99-99')
        );
      }

      return filtered;
    };

    if (groupBy === 'group') {
      const nativeGroups = boardData.groups.map((grp) => ({
        ...grp,
        items: filterAndSortItems(grp.items || []),
      }));

      if (hasFilter) {
        return nativeGroups.filter((g) => {
          const groupTitleMatches =
            Boolean(q) &&
            !personFilterId &&
            statusFilter === null &&
            g.title.toLowerCase().includes(q);
          return groupTitleMatches || g.items.length > 0;
        });
      }

      return showEmptyGroups
        ? nativeGroups
        : nativeGroups.filter((g) => g.items.length > 0);
    }

    const allFiltered = filterAndSortItems(
      boardData.groups.flatMap((g) => g.items || [])
    );

    if (groupBy === 'status') {
      const buckets = STATUS_OPTIONS.map((opt) => ({
        id: `status-${opt.value || 'empty'}`,
        title: opt.displayLabel || opt.label,
        color: opt.color,
        isVirtual: true,
        items: allFiltered.filter((it) => (it.status || '') === opt.value),
      }));
      return showEmptyGroups ? buckets : buckets.filter((b) => b.items.length > 0);
    }

    if (groupBy === 'person') {
      const personBuckets = people.map((p) => ({
        id: `person-${p.id}`,
        title: p.name,
        color: p.avatar_color || '#2563eb',
        isVirtual: true,
        items: allFiltered.filter((it) =>
          (it.assignees || []).some((a) => a.id === p.id)
        ),
      }));
      personBuckets.push({
        id: 'person-unassigned',
        title: 'Unassigned',
        color: '#94a3b8',
        isVirtual: true,
        items: allFiltered.filter((it) => !it.assignees || it.assignees.length === 0),
      });
      return showEmptyGroups
        ? personBuckets
        : personBuckets.filter((b) => b.items.length > 0);
    }

    if (groupBy === 'date') {
      const dateMap = new Map();
      for (const it of allFiltered) {
        const key = it.due_date || 'no-date';
        if (!dateMap.has(key)) dateMap.set(key, []);
        dateMap.get(key).push(it);
      }
      const keys = Array.from(dateMap.keys()).sort((a, b) =>
        a === 'no-date' ? 1 : b === 'no-date' ? -1 : a.localeCompare(b)
      );
      return keys.map((k, idx) => ({
        id: `date-${k}`,
        title: k === 'no-date' ? 'No Date' : formatBoardDate(k),
        color: k === 'no-date' ? '#94a3b8' : GROUP_COLORS[idx % GROUP_COLORS.length],
        isVirtual: true,
        items: dateMap.get(k),
      }));
    }

    return boardData.groups;
  }, [boardData, people, searchQuery, personFilterId, statusFilter, sortBy, groupBy, showEmptyGroups]);

  const currentUser = authUser || people[0] || {
    id: 1,
    name: 'nisha',
    initials: 'N',
    account_role: 'user',
    avatar_color: '#40389c',
  };
  const isAdmin = currentUser?.account_role === 'admin';

  const toggleSelectItem = (itemId) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const toggleSelectGroup = (ids, shouldSelect) => {
    setSelectedItemIds((prev) => {
      if (shouldSelect) {
        return Array.from(new Set([...prev, ...ids]));
      }
      return prev.filter((id) => !ids.includes(id));
    });
  };

  if (!authChecked) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#64748b',
        }}
      >
        Checking session...
      </div>
    );
  }

  if (!authUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-shell">
      <TopBar
        currentUser={currentUser}
        isAdmin={isAdmin}
        boardData={boardData}
        projects={projects}
        onSelectProject={(pid) => {
          setActiveRailSection('workspace');
          setActiveView('table');
          handleSelectProject(pid);
        }}
        onOpenAdminUsers={() => {
          setActiveRailSection('admin-users');
          setActiveView('admin-users');
        }}
        onOpenNewProject={() => setNewProjectModalOpen(true)}
        onOpenActivityLog={() => {
          setActiveRailSection('activity');
          setActiveView('activity');
        }}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
        onLogout={handleLogout}
      />

      <div className="main-body">
        <LeftRail
          activeSection={activeRailSection}
          isAdmin={isAdmin}
          onSelectSection={(sec) => {
            setActiveRailSection(sec);
            if (sec === 'workspace') setActiveView('table');
            else if (sec === 'mywork') setActiveView('mywork');
            else if (sec === 'activity') setActiveView('activity');
            else if (sec === 'insights') setActiveView('insights');
            else if (sec === 'automations') setActiveView('automate');
            else if (sec === 'admin-users' && isAdmin) setActiveView('admin-users');
            else if (sec === 'favorites') setActiveView('table');
          }}
        />

        {!(activeView === 'admin-users' && isAdmin) && (
          <WorkspaceSidebar
            workspace={workspace}
            projects={projects}
            activeProjectId={activeProjectId}
            boardData={boardData}
            peopleCount={people.length}
            isAdmin={isAdmin}
            onSelectProject={handleSelectProject}
            onOpenNewProject={() => setNewProjectModalOpen(true)}
            onRenameProject={handleRenameProject}
            onDeleteProject={handleDeleteProject}
            onRenameWorkspace={handleRenameWorkspace}
            onToggleFavoriteProject={handleToggleFavoriteProject}
            favoritesOnly={activeRailSection === 'favorites'}
          />
        )}

        <main className="board-canvas">
          {errorMsg && (
            <div
              style={{
                background: '#fee2e2',
                color: '#991b1b',
                padding: '10px 24px',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>
                Database / API Notice: {errorMsg}. Ensure PostgreSQL & backend are running.
              </span>
              <button
                className="secondary-btn"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={loadInitialData}
              >
                Retry
              </button>
            </div>
          )}

          {activeView === 'admin-users' && isAdmin ? (
            <AdminUsersView
              currentUser={currentUser}
              onPeopleChanged={async () => {
                const updatedPeople = await api.getPeople();
                setPeople(updatedPeople);
              }}
            />
          ) : loading ? (
            <div style={{ padding: 40, color: '#64748b' }}>
              Loading workspace...
            </div>
          ) : boardData?.project ? (
            <>
              <BoardHeader
                project={boardData.project}
                groups={boardData.groups || []}
                people={people}
                isAdmin={isAdmin}
                activeView={activeView}
                onChangeView={setActiveView}
                onRenameProject={handleRenameProject}
                onDeleteProject={handleDeleteProject}
                onTriggerNewGroup={openInlineNewGroup}
                onOpenInviteModal={() => setInviteModalOpen(true)}
                onExportCsv={handleExportCsv}
                canDeleteProject={projects.length > 1}
              />

              {activeView === 'table' && (
                <BoardToolbar
                  people={people}
                  columns={boardData.columns || []}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  personFilterId={personFilterId}
                  onPersonFilterChange={setPersonFilterId}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  groupBy={groupBy}
                  onGroupByChange={setGroupBy}
                  showEmptyGroups={showEmptyGroups}
                  onShowEmptyGroupsChange={setShowEmptyGroups}
                  allCollapsed={allCollapsed}
                  onToggleCollapseAll={handleToggleCollapseAll}
                  onQuickAddItem={handleQuickAddItem}
                  onAddGroup={openInlineNewGroup}
                  onToggleHideColumn={handleToggleHideColumn}
                  onOpenNewProject={() => setNewProjectModalOpen(true)}
                  onExportCsv={handleExportCsv}
                />
              )}

              <div className="board-scroll-area">
                {activeView === 'kanban' ? (
                  <BoardViews
                    groups={processedGroups}
                    onUpdateItem={handleUpdateItem}
                  />
                ) : activeView === 'mywork' ? (
                  <MyWorkView
                    groups={processedGroups}
                    people={people}
                    currentUser={currentUser}
                    onUpdateItem={handleUpdateItem}
                  />
                ) : activeView === 'insights' ? (
                  <InsightsView
                    groups={boardData.groups || []}
                    people={people}
                  />
                ) : activeView === 'automate' ? (
                  <AutomateView project={boardData.project} />
                ) : activeView === 'activity' ? (
                  <ActivityLogView
                    project={boardData.project}
                    people={people}
                  />
                ) : (
                  <>
                    {processedGroups.map((group) => (
                      <GroupSection
                        key={group.id}
                        group={group}
                        columns={boardData.columns || []}
                        searchQuery={searchQuery}
                        selectedItemIds={selectedItemIds}
                        onToggleSelectItem={toggleSelectItem}
                        onToggleSelectGroup={toggleSelectGroup}
                        activePopover={activePopover}
                        onUpdateGroup={handleUpdateGroup}
                        onDeleteGroup={handleDeleteGroup}
                        onCreateItem={handleCreateItem}
                        onUpdateItem={handleUpdateItem}
                        onDeleteItem={handleDeleteItem}
                        onCreateSubitem={handleCreateSubitem}
                        onUpdateSubitem={handleUpdateSubitem}
                        onDeleteSubitem={handleDeleteSubitem}
                        onOpenPopover={setActivePopover}
                        onOpenUpdates={(item) => setUpdatesDrawerItem(item)}
                        onOpenAddColumn={(rect) => setAddColumnAnchor(rect)}
                      />
                    ))}

                    {addingGroup ? (
                      <form
                        className="inline-new-group-card"
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleAddGroup(newGroupTitle || 'New Group', newGroupColor);
                        }}
                      >
                        <input
                          type="text"
                          className="form-input"
                          style={{ flex: 1, minWidth: 180, height: 34 }}
                          placeholder="Enter group name (e.g. TRACKS, TESTING)..."
                          value={newGroupTitle}
                          onChange={(e) => setNewGroupTitle(e.target.value)}
                          autoFocus
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          {GROUP_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setNewGroupColor(c)}
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                backgroundColor: c,
                                outline:
                                  newGroupColor === c ? '2px solid #0f172a' : 'none',
                                outlineOffset: 2,
                              }}
                            />
                          ))}
                        </div>
                        <button
                          type="submit"
                          className="primary-btn"
                          style={{
                            height: 34,
                            padding: '0 12px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Check size={14} />
                          <span>Create</span>
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setAddingGroup(false)}
                        >
                          <X size={16} />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className="add-new-group-btn"
                        onClick={openInlineNewGroup}
                      >
                        <Plus size={15} />
                        <span>Add new group</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <div style={{ padding: 40, color: '#64748b' }}>
              No project selected. Click + New Project to create a board.
            </div>
          )}
        </main>
      </div>

      {/* Bulk selection bar (non-destructive) */}
      <BulkActionBar
        count={selectedItemIds.length}
        onBulkSetStatus={handleBulkSetStatus}
        onDeleteSelected={handleBulkDelete}
        onClearSelection={() => setSelectedItemIds([])}
      />

      {/* Popovers */}
      {(activePopover?.type === 'item-person' ||
        activePopover?.type === 'subitem-owner') && (
          <PersonPicker
            anchorRect={activePopover.anchorRect}
            people={people}
            selectedIds={activePopover.selectedIds || []}
            isAdmin={isAdmin}
            onInvitePerson={handleInvitePerson}
            onChangeAssignees={(nextIds) => {
              if (activePopover.type === 'item-person') {
                handleChangeItemAssignees(activePopover.targetId, nextIds);
              } else {
                handleChangeSubitemOwners(activePopover.targetId, nextIds);
              }
            }}
            onClose={() => setActivePopover(null)}
          />
        )}

      {(activePopover?.type === 'item-status' ||
        activePopover?.type === 'subitem-status' ||
        activePopover?.type === 'item-custom-status') && (
          <StatusPicker
            anchorRect={activePopover.anchorRect}
            currentValue={activePopover.currentValue}
            variant={activePopover.variant || 'status'}
            onSelect={(val) => {
              if (activePopover.type === 'item-status') {
                handleUpdateItem(activePopover.targetId, { status: val });
              } else if (activePopover.type === 'subitem-status') {
                handleUpdateSubitem(activePopover.targetId, { status: val });
              } else {
                handleUpdateItem(activePopover.targetId, {
                  custom_values: {
                    ...(activePopover.currentCustomValues || {}),
                    [activePopover.columnId]: val,
                  },
                });
              }
            }}
            onClose={() => setActivePopover(null)}
          />
        )}

      {(activePopover?.type === 'item-date' ||
        activePopover?.type === 'subitem-date' ||
        activePopover?.type === 'item-custom-date') && (
          <DatePicker
            anchorRect={activePopover.anchorRect}
            currentValue={activePopover.currentValue}
            onSelect={(val) => {
              if (activePopover.type === 'item-date') {
                handleUpdateItem(activePopover.targetId, { due_date: val });
              } else if (activePopover.type === 'subitem-date') {
                handleUpdateSubitem(activePopover.targetId, { due_date: val });
              } else {
                handleUpdateItem(activePopover.targetId, {
                  custom_values: {
                    ...(activePopover.currentCustomValues || {}),
                    [activePopover.columnId]: val,
                  },
                });
              }
            }}
            onClose={() => setActivePopover(null)}
          />
        )}

      {addColumnAnchor && (
        <AddColumnPopover
          anchorRect={addColumnAnchor}
          onAddColumn={handleAddColumn}
          onClose={() => setAddColumnAnchor(null)}
        />
      )}

      {updatesDrawerItem && (
        <ItemUpdatesDrawer
          item={updatesDrawerItem}
          people={people}
          currentUser={currentUser}
          onClose={() => setUpdatesDrawerItem(null)}
          onUpdatesChanged={() => loadBoard(activeProjectId)}
        />
      )}

      {newProjectModalOpen && (
        <NewProjectModal
          onCreate={handleCreateProject}
          onClose={() => setNewProjectModalOpen(false)}
        />
      )}

      {inviteModalOpen && (
        <InvitePersonModal
          people={people}
          isAdmin={isAdmin}
          onInvite={handleInvitePerson}
          onClose={() => setInviteModalOpen(false)}
        />
      )}

      {changePasswordOpen && (
        <ChangePasswordModal onClose={() => setChangePasswordOpen(false)} />
      )}
    </div>
  );
}
