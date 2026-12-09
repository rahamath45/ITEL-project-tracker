const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'hashtic_auth_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      setAuthToken(null);
      window.dispatchEvent(new Event('auth:expired'));
    }
    let errorMessage = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      errorMessage = data.error || errorMessage;
    } catch {
      // ignore non-json error response
    }
    throw new Error(errorMessage);
  }

  return res.json();
}

export const api = {
  // Auth
  getSetupStatus: () => request('/auth/setup-status'),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  changePassword: (payload) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Admin User Management
  adminGetUsers: () => request('/admin/users'),
  adminCreateUser: (payload) =>
    request('/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateUser: (id, payload) =>
    request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminDeleteUser: (id) =>
    request(`/admin/users/${id}`, { method: 'DELETE' }),

  // Health
  health: () => request('/health'),

  // Workspaces
  getWorkspaces: () => request('/workspaces'),
  updateWorkspace: (id, payload) =>
    request(`/workspaces/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Projects (Boards)
  getProjects: () => request('/projects'),
  getProjectBoard: (projectId) => request(`/projects/${projectId}/board`),
  createProject: (payload) =>
    request('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (projectId, payload) =>
    request(`/projects/${projectId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteProject: (projectId) =>
    request(`/projects/${projectId}`, { method: 'DELETE' }),

  // Groups
  createGroup: (projectId, payload) =>
    request(`/projects/${projectId}/groups`, { method: 'POST', body: JSON.stringify(payload) }),
  updateGroup: (groupId, payload) =>
    request(`/groups/${groupId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteGroup: (groupId) =>
    request(`/groups/${groupId}`, { method: 'DELETE' }),

  // Items
  createItem: (groupId, payload) =>
    request(`/groups/${groupId}/items`, { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (itemId, payload) =>
    request(`/items/${itemId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteItem: (itemId) =>
    request(`/items/${itemId}`, { method: 'DELETE' }),
  bulkDeleteItems: (ids) =>
    request('/items/bulk-delete', { method: 'POST', body: JSON.stringify({ ids }) }),
  setItemAssignees: (itemId, personIds) =>
    request(`/items/${itemId}/assignees`, {
      method: 'PUT',
      body: JSON.stringify({ personIds }),
    }),

  // Subitems
  createSubitem: (itemId, payload) =>
    request(`/items/${itemId}/subitems`, { method: 'POST', body: JSON.stringify(payload) }),
  updateSubitem: (subitemId, payload) =>
    request(`/items/subitems/${subitemId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSubitem: (subitemId) =>
    request(`/items/subitems/${subitemId}`, { method: 'DELETE' }),
  setSubitemOwners: (subitemId, personIds) =>
    request(`/items/subitems/${subitemId}/owners`, {
      method: 'PUT',
      body: JSON.stringify({ personIds }),
    }),

  // Updates (Comments), Activity & Files
  getItemUpdates: (itemId) => request(`/items/${itemId}/updates`),
  createItemUpdate: (itemId, payload) =>
    request(`/items/${itemId}/updates`, { method: 'POST', body: JSON.stringify(payload) }),
  toggleUpdateLike: (updateId, personId) =>
    request(`/items/updates/${updateId}/like`, {
      method: 'POST',
      body: JSON.stringify({ person_id: personId }),
    }),
  deleteItemUpdate: (updateId) =>
    request(`/items/updates/${updateId}`, { method: 'DELETE' }),
  getItemActivity: (itemId) => request(`/items/${itemId}/activity`),
  getActivityLogs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/activity${suffix}`);
  },
  getInboxUpdates: () => request('/activity/inbox'),
  getItemFiles: (itemId) => request(`/items/${itemId}/files`),
  createItemFile: (itemId, payload) =>
    request(`/items/${itemId}/files`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteItemFile: (fileId) =>
    request(`/items/files/${fileId}`, { method: 'DELETE' }),

  // Columns
  createColumn: (projectId, payload) =>
    request(`/projects/${projectId}/columns`, { method: 'POST', body: JSON.stringify(payload) }),
  updateColumn: (columnId, payload) =>
    request(`/columns/${columnId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteColumn: (columnId) =>
    request(`/columns/${columnId}`, { method: 'DELETE' }),

  // People
  getPeople: () => request('/people'),
  createPerson: (payload) =>
    request('/people', { method: 'POST', body: JSON.stringify(payload) }),
  deletePerson: (personId) =>
    request(`/people/${personId}`, { method: 'DELETE' }),

  // Automations
  getAutomations: (projectId) =>
    request(`/automations${projectId ? `?projectId=${projectId}` : ''}`),
  createAutomation: (payload) =>
    request('/automations', { method: 'POST', body: JSON.stringify(payload) }),
  updateAutomation: (id, payload) =>
    request(`/automations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteAutomation: (id) =>
    request(`/automations/${id}`, { method: 'DELETE' }),
};
