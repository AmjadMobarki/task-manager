import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../services/api';

// Tab Components
function TabButton({ active, onClick, children, icon }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
        active
          ? 'border-blue-500 text-blue-600 bg-blue-50'
          : 'border-transparent text-gray-600 hover:text-gray-800 hover:bg-gray-50'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

// Active Directory Settings
function ActiveDirectorySettings() {
  const [config, setConfig] = useState({
    ad_enabled: 'false',
    ad_server: '',
    ad_port: '389',
    ad_base_dn: '',
    ad_username: '',
    ad_password: '',
    ad_use_ssl: 'false'
  });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const { data: settings } = useQuery({
    queryKey: ['ad-settings'],
    queryFn: adminApi.getADSettings
  });

  const queryClient = useQueryClient();
  const updateMutation = useMutation({
    mutationFn: (settings) => adminApi.updateSettings({ active_directory: settings }),
    onSuccess: () => queryClient.invalidateQueries(['ad-settings'])
  });

  const handleSave = () => {
    updateMutation.mutate(config);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await adminApi.testADConnection({
        server: config.ad_server,
        port: config.ad_port,
        baseDN: config.ad_base_dn,
        username: config.ad_username,
        password: config.ad_password
      });
      setTestResult({ success: true, message: result.message });
    } catch (error) {
      setTestResult({ success: false, message: error.message });
    }
    setTesting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">Active Directory Integration</h3>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={config.ad_enabled === 'true'}
            onChange={(e) => setConfig({ ...config, ad_enabled: e.target.checked ? 'true' : 'false' })}
            className="w-4 h-4 rounded border-gray-300"
          />
          <span className="text-sm text-gray-600">Enable AD Authentication</span>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Server Address</label>
          <input
            type="text"
            value={config.ad_server}
            onChange={(e) => setConfig({ ...config, ad_server: e.target.value })}
            placeholder="ldap.example.com"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
          <input
            type="text"
            value={config.ad_port}
            onChange={(e) => setConfig({ ...config, ad_port: e.target.value })}
            placeholder="389"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Base DN</label>
          <input
            type="text"
            value={config.ad_base_dn}
            onChange={(e) => setConfig({ ...config, ad_base_dn: e.target.value })}
            placeholder="DC=example,DC=com"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bind Username</label>
          <input
            type="text"
            value={config.ad_username}
            onChange={(e) => setConfig({ ...config, ad_username: e.target.value })}
            placeholder="CN=admin,DC=example,DC=com"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bind Password</label>
          <input
            type="password"
            value={config.ad_password}
            onChange={(e) => setConfig({ ...config, ad_password: e.target.value })}
            placeholder="••••••••"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={config.ad_use_ssl === 'true'}
              onChange={(e) => setConfig({ ...config, ad_use_ssl: e.target.checked ? 'true' : 'false' })}
              className="w-4 h-4 rounded border-gray-300"
            />
            <span className="text-sm text-gray-600">Use SSL/TLS (LDAPS)</span>
          </label>
        </div>
      </div>

      {testResult && (
        <div className={`p-3 rounded-lg ${testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {testResult.message}
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={handleTest}
          disabled={testing}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          {testing ? 'Testing...' : 'Test Connection'}
        </button>
        <button
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}

// User Management
function UserManagement() {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'USER' });

  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => adminApi.getUsers({ search })
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users']);
      setShowModal(false);
      setFormData({ name: '', email: '', password: '', role: 'USER' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users']);
      setShowModal(false);
      setEditUser(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteUser,
    onSuccess: () => queryClient.invalidateQueries(['admin-users'])
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editUser) {
      updateMutation.mutate({ id: editUser.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const openEdit = (user) => {
    setEditUser(user);
    setFormData({ name: user.name, email: user.email, password: '', role: user.role });
    setShowModal(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-64"
        />
        <button
          onClick={() => { setEditUser(null); setFormData({ name: '', email: '', password: '', role: 'USER' }); setShowModal(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
        >
          Add User
        </button>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Boards</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : data?.users?.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.role === 'SUPER_ADMIN' ? 'bg-purple-100 text-purple-700' :
                    user.role === 'ADMIN' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{user._count?.boards || 0}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(user)} className="text-blue-600 hover:text-blue-800 text-sm">Edit</button>
                    <button
                      onClick={() => { if (confirm('Delete this user?')) deleteMutation.mutate(user.id); }}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* User Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">{editUser ? 'Edit User' : 'Add User'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password {editUser && <span className="text-gray-400">(leave blank to keep current)</span>}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  {...(!editUser && { required: true })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                  {editUser ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Activity Logs
function ActivityLogs() {
  const [filters, setFilters] = useState({ action: '', entity: '' });

  const { data: logs, isLoading } = useQuery({
    queryKey: ['admin-logs', filters],
    queryFn: () => adminApi.getLogs(filters)
  });

  const { data: stats } = useQuery({
    queryKey: ['admin-logs-stats'],
    queryFn: adminApi.getLogStats
  });

  const formatDate = (date) => new Date(date).toLocaleString();

  const actionColors = {
    CREATE: 'bg-green-100 text-green-700',
    UPDATE: 'bg-blue-100 text-blue-700',
    DELETE: 'bg-red-100 text-red-700',
    TEST: 'bg-yellow-100 text-yellow-700'
  };

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-gray-800">{stats?.total || 0}</p>
          <p className="text-sm text-gray-500">Total Logs</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-gray-800">{stats?.last24h || 0}</p>
          <p className="text-sm text-gray-500">Last 24 Hours</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-gray-800">{stats?.last7d || 0}</p>
          <p className="text-sm text-gray-500">Last 7 Days</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <select
          value={filters.action}
          onChange={(e) => setFilters({ ...filters, action: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Actions</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
          <option value="TEST">Test</option>
        </select>
        <select
          value={filters.entity}
          onChange={(e) => setFilters({ ...filters, entity: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Entities</option>
          <option value="user">User</option>
          <option value="settings">Settings</option>
          <option value="api_key">API Key</option>
          <option value="active_directory">Active Directory</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entity</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : logs?.logs?.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No logs found</td></tr>
            ) : logs?.logs?.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-600">{formatDate(log.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${actionColors[log.action] || 'bg-gray-100 text-gray-700'}`}>
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{log.entity}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{log.userEmail || '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{log.details || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// API Keys Management
function ApiKeysManagement() {
  const [showModal, setShowModal] = useState(false);
  const [newKey, setNewKey] = useState(null);
  const [formData, setFormData] = useState({ name: '', permissions: [], expiresAt: '' });

  const queryClient = useQueryClient();
  const { data: apiKeys, isLoading } = useQuery({
    queryKey: ['admin-api-keys'],
    queryFn: adminApi.getApiKeys
  });

  const createMutation = useMutation({
    mutationFn: adminApi.createApiKey,
    onSuccess: (data) => {
      queryClient.invalidateQueries(['admin-api-keys']);
      setNewKey(data.key);
      setFormData({ name: '', permissions: [], expiresAt: '' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteApiKey,
    onSuccess: () => queryClient.invalidateQueries(['admin-api-keys'])
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => adminApi.updateApiKey(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries(['admin-api-keys'])
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const permissions = ['read:boards', 'write:boards', 'read:tasks', 'write:tasks', 'read:users', 'admin'];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-600">Manage API keys for external integrations</p>
        <button
          onClick={() => { setShowModal(true); setNewKey(null); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
        >
          Create API Key
        </button>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Key</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Used</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : apiKeys?.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No API keys</td></tr>
            ) : apiKeys?.map((key) => (
              <tr key={key.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-medium text-gray-800">{key.name}</td>
                <td className="px-4 py-3 text-sm font-mono text-gray-600">{key.key}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleMutation.mutate({ id: key.id, isActive: !key.isActive })}
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      key.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {key.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {key.lastUsed ? new Date(key.lastUsed).toLocaleDateString() : 'Never'}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => { if (confirm('Delete this API key?')) deleteMutation.mutate(key.id); }}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">Create API Key</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {newKey ? (
              <div className="p-4 space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-sm text-yellow-800 font-medium">Save this key now - you won't be able to see it again!</p>
                </div>
                <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm break-all">{newKey}</div>
                <button
                  onClick={() => { navigator.clipboard.writeText(newKey); }}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Copy to Clipboard
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  className="w-full px-4 py-2 border rounded-lg text-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="My Integration"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Permissions</label>
                  <div className="space-y-2">
                    {permissions.map((perm) => (
                      <label key={perm} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={formData.permissions.includes(perm)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({ ...formData, permissions: [...formData.permissions, perm] });
                            } else {
                              setFormData({ ...formData, permissions: formData.permissions.filter(p => p !== perm) });
                            }
                          }}
                          className="w-4 h-4 rounded border-gray-300"
                        />
                        <span className="text-sm text-gray-600">{perm}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expires At (optional)</label>
                  <input
                    type="date"
                    value={formData.expiresAt}
                    onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
                    Create
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// General Settings
function GeneralSettings() {
  const [settings, setSettings] = useState({
    app_name: 'Task Manager',
    app_description: '',
    maintenance_mode: 'false',
    allow_registration: 'true',
    default_user_role: 'USER',
    session_timeout: '7',
    max_boards_per_user: '50',
    max_tasks_per_board: '500'
  });

  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: adminApi.getSettings
  });

  const updateMutation = useMutation({
    mutationFn: (settings) => adminApi.updateSettings({ general: settings }),
    onSuccess: () => queryClient.invalidateQueries(['admin-settings'])
  });

  const handleSave = () => {
    updateMutation.mutate(settings);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-800">General Settings</h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Application Name</label>
          <input
            type="text"
            value={settings.app_name}
            onChange={(e) => setSettings({ ...settings, app_name: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Default User Role</label>
          <select
            value={settings.default_user_role}
            onChange={(e) => setSettings({ ...settings, default_user_role: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Session Timeout (days)</label>
          <input
            type="number"
            value={settings.session_timeout}
            onChange={(e) => setSettings({ ...settings, session_timeout: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Max Boards Per User</label>
          <input
            type="number"
            value={settings.max_boards_per_user}
            onChange={(e) => setSettings({ ...settings, max_boards_per_user: e.target.value })}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.allow_registration === 'true'}
              onChange={(e) => setSettings({ ...settings, allow_registration: e.target.checked ? 'true' : 'false' })}
              className="w-4 h-4 rounded border-gray-300"
            />
            <span className="text-sm text-gray-600">Allow new user registration</span>
          </label>
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.maintenance_mode === 'true'}
              onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked ? 'true' : 'false' })}
              className="w-4 h-4 rounded border-gray-300"
            />
            <span className="text-sm text-gray-600">Maintenance Mode (disables access for non-admins)</span>
          </label>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={updateMutation.isPending}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
      >
        {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
}

// System Info
function SystemInfo() {
  const { data: system, isLoading } = useQuery({
    queryKey: ['admin-system'],
    queryFn: adminApi.getSystemInfo,
    refetchInterval: 10000
  });

  const formatBytes = (bytes) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  if (isLoading) return <div className="text-center py-8 text-gray-500">Loading...</div>;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-800">System Information</h3>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-blue-600">{system?.stats?.users || 0}</p>
          <p className="text-sm text-gray-500">Total Users</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-green-600">{system?.stats?.boards || 0}</p>
          <p className="text-sm text-gray-500">Total Boards</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-purple-600">{system?.stats?.tasks || 0}</p>
          <p className="text-sm text-gray-500">Total Tasks</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-orange-600">{system?.stats?.logs || 0}</p>
          <p className="text-sm text-gray-500">Activity Logs</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border p-4">
        <h4 className="font-medium text-gray-800 mb-3">Server Information</h4>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Node.js Version</p>
            <p className="font-medium">{system?.server?.nodeVersion}</p>
          </div>
          <div>
            <p className="text-gray-500">Platform</p>
            <p className="font-medium">{system?.server?.platform}</p>
          </div>
          <div>
            <p className="text-gray-500">Uptime</p>
            <p className="font-medium">{formatUptime(system?.server?.uptime || 0)}</p>
          </div>
          <div>
            <p className="text-gray-500">Memory Usage</p>
            <p className="font-medium">{formatBytes(system?.server?.memoryUsage?.heapUsed || 0)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main Control Panel Component
export default function ControlPanel() {
  const [activeTab, setActiveTab] = useState('general');

  const tabs = [
    { id: 'general', label: 'General', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
    { id: 'users', label: 'Users', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg> },
    { id: 'ad', label: 'Active Directory', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
    { id: 'api', label: 'API Keys', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg> },
    { id: 'logs', label: 'Activity Logs', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
    { id: 'system', label: 'System', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg> }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Control Panel</h2>

      {/* Tabs */}
      <div className="bg-white rounded-lg border">
        <div className="flex border-b overflow-x-auto">
          {tabs.map((tab) => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              icon={tab.icon}
            >
              {tab.label}
            </TabButton>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'general' && <GeneralSettings />}
          {activeTab === 'users' && <UserManagement />}
          {activeTab === 'ad' && <ActiveDirectorySettings />}
          {activeTab === 'api' && <ApiKeysManagement />}
          {activeTab === 'logs' && <ActivityLogs />}
          {activeTab === 'system' && <SystemInfo />}
        </div>
      </div>
    </div>
  );
}
