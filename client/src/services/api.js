const API_BASE = '/api';

function getAuthHeader() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse(response) {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }
  if (response.status === 204) return null;
  return response.json();
}

// Auth API
export const authApi = {
  register: async (email, password, name) => {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    });
    return handleResponse(response);
  },

  login: async (email, password) => {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(response);
  },

  me: async () => {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// Board API
export const boardApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE}/boards`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE}/boards/${id}`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE}/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE}/boards/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE}/boards/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// List API
export const listApi = {
  create: async (data) => {
    const response = await fetch(`${API_BASE}/lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE}/lists/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE}/lists/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  reorder: async (boardId, listIds) => {
    const response = await fetch(`${API_BASE}/lists/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ boardId, listIds })
    });
    return handleResponse(response);
  }
};

// Task API
export const taskApi = {
  getById: async (id) => {
    const response = await fetch(`${API_BASE}/tasks/${id}`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE}/tasks/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  move: async (id, listId, position) => {
    const response = await fetch(`${API_BASE}/tasks/${id}/move`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ listId, position })
    });
    return handleResponse(response);
  },

  reorder: async (listId, taskIds) => {
    const response = await fetch(`${API_BASE}/tasks/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ listId, taskIds })
    });
    return handleResponse(response);
  },

  getCategories: async () => {
    const response = await fetch(`${API_BASE}/tasks/categories`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// Member API
export const memberApi = {
  getBoardMembers: async (boardId) => {
    const response = await fetch(`${API_BASE}/boards/${boardId}/members`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  addBoardMember: async (boardId, email) => {
    const response = await fetch(`${API_BASE}/boards/${boardId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ email })
    });
    return handleResponse(response);
  },

  removeBoardMember: async (boardId, userId) => {
    const response = await fetch(`${API_BASE}/boards/${boardId}/members/${userId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  assignTask: async (taskId, userId) => {
    const response = await fetch(`${API_BASE}/tasks/${taskId}/assignees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ userId })
    });
    return handleResponse(response);
  },

  unassignTask: async (taskId, userId) => {
    const response = await fetch(`${API_BASE}/tasks/${taskId}/assignees/${userId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// Checklist API
export const checklistApi = {
  getChecklists: async (taskId) => {
    const response = await fetch(`${API_BASE}/tasks/${taskId}/checklists`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  createChecklist: async (taskId, title) => {
    const response = await fetch(`${API_BASE}/tasks/${taskId}/checklists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title })
    });
    return handleResponse(response);
  },

  updateChecklist: async (checklistId, data) => {
    const response = await fetch(`${API_BASE}/checklists/${checklistId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  deleteChecklist: async (checklistId) => {
    const response = await fetch(`${API_BASE}/checklists/${checklistId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  addItem: async (checklistId, title) => {
    const response = await fetch(`${API_BASE}/checklists/${checklistId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title })
    });
    return handleResponse(response);
  },

  updateItem: async (itemId, data) => {
    const response = await fetch(`${API_BASE}/checklist-items/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  toggleItem: async (itemId) => {
    const response = await fetch(`${API_BASE}/checklist-items/${itemId}/toggle`, {
      method: 'PUT',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  deleteItem: async (itemId) => {
    const response = await fetch(`${API_BASE}/checklist-items/${itemId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// Dashboard API
export const dashboardApi = {
  getStats: async () => {
    const response = await fetch(`${API_BASE}/dashboard/stats`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// Admin API
export const adminApi = {
  // Settings
  getSettings: async () => {
    const response = await fetch(`${API_BASE}/admin/settings`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  updateSettings: async (settings) => {
    const response = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ settings })
    });
    return handleResponse(response);
  },

  getADSettings: async () => {
    const response = await fetch(`${API_BASE}/admin/settings/ad`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  testADConnection: async (config) => {
    const response = await fetch(`${API_BASE}/admin/settings/ad/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(config)
    });
    return handleResponse(response);
  },

  // Users
  getUsers: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE}/admin/users?${query}`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  createUser: async (data) => {
    const response = await fetch(`${API_BASE}/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  updateUser: async (id, data) => {
    const response = await fetch(`${API_BASE}/admin/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  deleteUser: async (id) => {
    const response = await fetch(`${API_BASE}/admin/users/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  // Logs
  getLogs: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE}/admin/logs?${query}`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  getLogStats: async () => {
    const response = await fetch(`${API_BASE}/admin/logs/stats`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  // API Keys
  getApiKeys: async () => {
    const response = await fetch(`${API_BASE}/admin/api-keys`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  createApiKey: async (data) => {
    const response = await fetch(`${API_BASE}/admin/api-keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  updateApiKey: async (id, data) => {
    const response = await fetch(`${API_BASE}/admin/api-keys/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data)
    });
    return handleResponse(response);
  },

  deleteApiKey: async (id) => {
    const response = await fetch(`${API_BASE}/admin/api-keys/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  },

  // System
  getSystemInfo: async () => {
    const response = await fetch(`${API_BASE}/admin/system`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(response);
  }
};

// AI API
export const aiApi = {
  checkHealth: async () => {
    const response = await fetch(`${API_BASE}/ai/health`);
    return handleResponse(response);
  },

  breakdown: async (title, description) => {
    const response = await fetch(`${API_BASE}/ai/breakdown`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title, description })
    });
    return handleResponse(response);
  },

  prioritize: async (title, description) => {
    const response = await fetch(`${API_BASE}/ai/prioritize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title, description })
    });
    return handleResponse(response);
  },

  categorize: async (title, description) => {
    const response = await fetch(`${API_BASE}/ai/categorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title, description })
    });
    return handleResponse(response);
  }
};
