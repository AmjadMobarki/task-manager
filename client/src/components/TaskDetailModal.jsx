import { useState, useEffect } from 'react';
import { useUpdateTask, useDeleteTask } from '../hooks/useTasks';
import { memberApi, checklistApi } from '../services/api';
import { useQueryClient } from '@tanstack/react-query';

export default function TaskDetailModal({ task, lists, boardMembers, onClose }) {
  const queryClient = useQueryClient();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [priority, setPriority] = useState(task.priority);
  const [listId, setListId] = useState(task.listId);
  const [dueDate, setDueDate] = useState(task.dueDate ? task.dueDate.split('T')[0] : '');
  const [startDate, setStartDate] = useState(task.startDate ? task.startDate.split('T')[0] : '');
  const [category, setCategory] = useState(task.category || '');

  const [checklists, setChecklists] = useState(task.checklists || []);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [addingChecklist, setAddingChecklist] = useState(false);
  const [newItemTitles, setNewItemTitles] = useState({});

  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const assignees = task.assignees?.map(a => a.user) || [];

  const handleSave = async () => {
    try {
      await updateTask.mutateAsync({
        id: task.id,
        data: {
          title,
          description,
          priority,
          listId,
          dueDate: dueDate || null,
          startDate: startDate || null,
          category: category || null
        }
      });
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleDelete = async () => {
    if (confirm('Delete this card?')) {
      try {
        await deleteTask.mutateAsync(task.id);
        onClose();
      } catch (error) {
        console.error('Failed to delete task:', error);
      }
    }
  };

  const handleAssign = async (userId) => {
    try {
      await memberApi.assignTask(task.id, userId);
      queryClient.invalidateQueries({ queryKey: ['boards'] });
      setShowMemberPicker(false);
    } catch (error) {
      console.error('Failed to assign task:', error);
    }
  };

  const handleUnassign = async (userId) => {
    try {
      await memberApi.unassignTask(task.id, userId);
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    } catch (error) {
      console.error('Failed to unassign task:', error);
    }
  };

  const handleAddChecklist = async () => {
    if (!newChecklistTitle.trim()) return;
    try {
      const checklist = await checklistApi.createChecklist(task.id, newChecklistTitle.trim());
      setChecklists([...checklists, checklist]);
      setNewChecklistTitle('');
      setAddingChecklist(false);
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    } catch (error) {
      console.error('Failed to create checklist:', error);
    }
  };

  const handleDeleteChecklist = async (checklistId) => {
    try {
      await checklistApi.deleteChecklist(checklistId);
      setChecklists(checklists.filter(c => c.id !== checklistId));
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    } catch (error) {
      console.error('Failed to delete checklist:', error);
    }
  };

  const handleAddItem = async (checklistId) => {
    const title = newItemTitles[checklistId]?.trim();
    if (!title) return;
    try {
      const item = await checklistApi.addItem(checklistId, title);
      setChecklists(checklists.map(c =>
        c.id === checklistId ? { ...c, items: [...c.items, item] } : c
      ));
      setNewItemTitles({ ...newItemTitles, [checklistId]: '' });
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    } catch (error) {
      console.error('Failed to add item:', error);
    }
  };

  const handleToggleItem = async (checklistId, itemId) => {
    try {
      const updatedItem = await checklistApi.toggleItem(itemId);
      setChecklists(checklists.map(c =>
        c.id === checklistId
          ? { ...c, items: c.items.map(i => i.id === itemId ? updatedItem : i) }
          : c
      ));
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    } catch (error) {
      console.error('Failed to toggle item:', error);
    }
  };

  const handleDeleteItem = async (checklistId, itemId) => {
    try {
      await checklistApi.deleteItem(itemId);
      setChecklists(checklists.map(c =>
        c.id === checklistId
          ? { ...c, items: c.items.filter(i => i.id !== itemId) }
          : c
      ));
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  };

  const getChecklistProgress = (checklist) => {
    if (!checklist.items?.length) return 0;
    const completed = checklist.items.filter(i => i.isCompleted).length;
    return Math.round((completed / checklist.items.length) * 100);
  };

  const availableMembers = boardMembers.filter(
    m => !assignees.some(a => a.id === m.id)
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-gray-100 rounded-lg shadow-xl w-full max-w-2xl my-8">
        {/* Header */}
        <div className="p-4 flex items-start justify-between">
          <div className="flex-1">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleSave}
              className="text-xl font-semibold bg-transparent border-0 w-full focus:bg-white focus:ring-2 focus:ring-blue-500 rounded px-2 py-1 -ml-2"
            />
            <p className="text-sm text-gray-500 mt-1">
              in list <span className="underline">{lists.find(l => l.id === listId)?.name}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 p-1"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-4 pb-4 flex gap-4">
          {/* Main content */}
          <div className="flex-1 space-y-4">
            {/* Assignees */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Members</h3>
              <div className="flex flex-wrap gap-2">
                {assignees.map(user => (
                  <div
                    key={user.id}
                    className="flex items-center gap-2 bg-gray-200 rounded-full px-3 py-1"
                  >
                    <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm">{user.name}</span>
                    <button
                      onClick={() => handleUnassign(user.id)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
                <div className="relative">
                  <button
                    onClick={() => setShowMemberPicker(!showMemberPicker)}
                    className="w-8 h-8 rounded-full bg-gray-300 hover:bg-gray-400 flex items-center justify-center"
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                  {showMemberPicker && availableMembers.length > 0 && (
                    <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border z-10 w-48">
                      {availableMembers.map(member => (
                        <button
                          key={member.id}
                          onClick={() => handleAssign(member.id)}
                          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 text-left"
                        >
                          <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                            {member.name?.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm">{member.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleSave}
                placeholder="Add a more detailed description..."
                className="w-full border rounded-lg px-3 py-2 text-sm min-h-[100px] focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Checklists */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-700">Checklists</h3>
                {!addingChecklist && (
                  <button
                    onClick={() => setAddingChecklist(true)}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Add checklist
                  </button>
                )}
              </div>

              {addingChecklist && (
                <div className="mb-4 bg-white rounded-lg p-3 border">
                  <input
                    type="text"
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                    placeholder="Checklist title"
                    className="w-full border rounded px-2 py-1 text-sm mb-2"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleAddChecklist}
                      className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setAddingChecklist(false);
                        setNewChecklistTitle('');
                      }}
                      className="px-3 py-1 text-gray-600 text-sm hover:bg-gray-100 rounded"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {checklists.map(checklist => (
                <div key={checklist.id} className="mb-4 bg-white rounded-lg p-3 border">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-sm">{checklist.title}</h4>
                    <button
                      onClick={() => handleDeleteChecklist(checklist.id)}
                      className="text-gray-400 hover:text-red-500 text-xs"
                    >
                      Delete
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs text-gray-500">{getChecklistProgress(checklist)}%</span>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full">
                      <div
                        className="h-2 bg-green-500 rounded-full transition-all"
                        style={{ width: `${getChecklistProgress(checklist)}%` }}
                      />
                    </div>
                  </div>

                  {/* Items */}
                  <div className="space-y-1">
                    {checklist.items?.map(item => (
                      <div key={item.id} className="flex items-center gap-2 group">
                        <input
                          type="checkbox"
                          checked={item.isCompleted}
                          onChange={() => handleToggleItem(checklist.id, item.id)}
                          className="rounded"
                        />
                        <span className={`flex-1 text-sm ${item.isCompleted ? 'line-through text-gray-400' : ''}`}>
                          {item.title}
                        </span>
                        <button
                          onClick={() => handleDeleteItem(checklist.id, item.id)}
                          className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add item */}
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={newItemTitles[checklist.id] || ''}
                      onChange={(e) => setNewItemTitles({ ...newItemTitles, [checklist.id]: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddItem(checklist.id)}
                      placeholder="Add an item"
                      className="flex-1 border rounded px-2 py-1 text-sm"
                    />
                    <button
                      onClick={() => handleAddItem(checklist.id)}
                      className="px-2 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-48 space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">List</label>
              <select
                value={listId}
                onChange={(e) => {
                  setListId(e.target.value);
                  setTimeout(handleSave, 0);
                }}
                className="w-full mt-1 border rounded px-2 py-1.5 text-sm"
              >
                {lists.map(list => (
                  <option key={list.id} value={list.id}>{list.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Priority</label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setTimeout(handleSave, 0);
                }}
                className="w-full mt-1 border rounded px-2 py-1.5 text-sm"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setTimeout(handleSave, 0);
                }}
                className="w-full mt-1 border rounded px-2 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  setTimeout(handleSave, 0);
                }}
                className="w-full mt-1 border rounded px-2 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onBlur={handleSave}
                placeholder="Add category"
                className="w-full mt-1 border rounded px-2 py-1.5 text-sm"
              />
            </div>

            <hr className="my-4" />

            <button
              onClick={handleDelete}
              className="w-full px-3 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 text-sm"
            >
              Delete Card
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
