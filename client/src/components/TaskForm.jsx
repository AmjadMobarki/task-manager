import { useState, useEffect, useRef } from 'react';
import { useCreateTask, useUpdateTask } from '../hooks/useTasks';
import { useBreakdown, usePrioritize, useCategorize, useAIHealth } from '../hooks/useAI';

// Debounce hook
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

export default function TaskForm({ task, listId, lists, onClose }) {
  const isEditing = !!task?.id;
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const breakdown = useBreakdown();
  const prioritize = usePrioritize();
  const categorize = useCategorize();
  const { data: aiHealth } = useAIHealth();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    listId: listId || '',
    category: '',
    dueDate: ''
  });

  const [suggestedSubtasks, setSuggestedSubtasks] = useState([]);
  const [aiReasoning, setAiReasoning] = useState('');
  const [autoSuggestEnabled, setAutoSuggestEnabled] = useState(true);
  const hasAutoSuggested = useRef({ priority: false, category: false });

  // Debounce title for auto-suggestions (800ms delay)
  const debouncedTitle = useDebounce(formData.title, 800);

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'MEDIUM',
        listId: task.listId || listId || '',
        category: task.category || '',
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : ''
      });
    } else if (listId) {
      setFormData(prev => ({ ...prev, listId }));
    }
  }, [task, listId]);

  // Auto-suggest priority and category when title changes
  useEffect(() => {
    if (
      !isEditing &&
      autoSuggestEnabled &&
      debouncedTitle.trim().length >= 5 &&
      aiHealth?.status === 'connected' &&
      !hasAutoSuggested.current.priority
    ) {
      // Auto-suggest priority
      prioritize.mutate(
        { title: debouncedTitle, description: formData.description },
        {
          onSuccess: (result) => {
            setFormData(prev => ({
              ...prev,
              priority: result.priority,
              dueDate: result.suggestedDueDate ? result.suggestedDueDate.split('T')[0] : prev.dueDate
            }));
            setAiReasoning(result.reasoning);
            hasAutoSuggested.current.priority = true;
          }
        }
      );

      // Auto-suggest category
      if (!hasAutoSuggested.current.category) {
        categorize.mutate(
          { title: debouncedTitle, description: formData.description },
          {
            onSuccess: (result) => {
              setFormData(prev => ({ ...prev, category: result.category }));
              hasAutoSuggested.current.category = true;
            }
          }
        );
      }
    }
  }, [debouncedTitle, isEditing, autoSuggestEnabled, aiHealth?.status]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Reset auto-suggest flags when title changes significantly
    if (name === 'title') {
      hasAutoSuggested.current = { priority: false, category: false };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    if (!formData.listId) return;

    const data = {
      ...formData,
      dueDate: formData.dueDate || null
    };

    try {
      if (isEditing) {
        await updateTask.mutateAsync({ id: task.id, data });
      } else {
        const newTask = await createTask.mutateAsync(data);

        if (suggestedSubtasks.length > 0) {
          for (const subtask of suggestedSubtasks.filter(s => s.selected)) {
            await createTask.mutateAsync({
              title: subtask.title,
              description: subtask.description,
              parentId: newTask.id,
              priority: formData.priority,
              listId: formData.listId
            });
          }
        }
      }
      onClose();
    } catch (error) {
      console.error('Failed to save task:', error);
    }
  };

  const handleBreakdown = async () => {
    if (!formData.title.trim()) return;

    try {
      const result = await breakdown.mutateAsync({
        title: formData.title,
        description: formData.description
      });
      setSuggestedSubtasks(result.subtasks.map(s => ({ ...s, selected: true })));
    } catch (error) {
      console.error('Failed to get breakdown:', error);
    }
  };

  const handlePrioritize = async () => {
    if (!formData.title.trim()) return;

    try {
      const result = await prioritize.mutateAsync({
        title: formData.title,
        description: formData.description
      });
      setFormData(prev => ({
        ...prev,
        priority: result.priority,
        dueDate: result.suggestedDueDate ? result.suggestedDueDate.split('T')[0] : prev.dueDate
      }));
      setAiReasoning(result.reasoning);
    } catch (error) {
      console.error('Failed to get priority:', error);
    }
  };

  const handleCategorize = async () => {
    if (!formData.title.trim()) return;

    try {
      const result = await categorize.mutateAsync({
        title: formData.title,
        description: formData.description
      });
      setFormData(prev => ({ ...prev, category: result.category }));
      setAiReasoning(result.reasoning);
    } catch (error) {
      console.error('Failed to get category:', error);
    }
  };

  const toggleSubtask = (index) => {
    setSuggestedSubtasks(prev =>
      prev.map((s, i) => i === index ? { ...s, selected: !s.selected } : s)
    );
  };

  const isAIAvailable = aiHealth?.status === 'connected';
  const isLoading = breakdown.isPending || prioritize.isPending || categorize.isPending;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isEditing ? 'Edit Card' : 'Create Card'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <div className="relative">
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter card title (AI suggests as you type)"
              />
              {(prioritize.isPending || categorize.isPending) && !isEditing && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>
            {isAIAvailable && !isEditing && (
              <p className="text-xs text-gray-500 mt-1">
                AI will auto-suggest priority & category as you type
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter card description"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priority
                {prioritize.isPending && <span className="ml-2 text-blue-500 text-xs">(suggesting...)</span>}
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                List
              </label>
              <select
                name="listId"
                value={formData.listId}
                onChange={handleChange}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                {lists?.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
                {categorize.isPending && <span className="ml-2 text-blue-500 text-xs">(suggesting...)</span>}
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., Work, Personal"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* AI Suggestions Section */}
          {!isEditing && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">AI Actions</span>
                {!isAIAvailable && (
                  <span className="text-xs text-red-500">Ollama not connected</span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleBreakdown}
                  disabled={!isAIAvailable || isLoading || !formData.title.trim()}
                  className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  {breakdown.isPending ? (
                    <span className="animate-spin h-4 w-4 border-2 border-purple-500 border-t-transparent rounded-full"></span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                    </svg>
                  )}
                  Break Down
                </button>

                <button
                  type="button"
                  onClick={handlePrioritize}
                  disabled={!isAIAvailable || isLoading || !formData.title.trim()}
                  className="px-3 py-1.5 text-sm bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  {prioritize.isPending ? (
                    <span className="animate-spin h-4 w-4 border-2 border-orange-500 border-t-transparent rounded-full"></span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                    </svg>
                  )}
                  Re-prioritize
                </button>

                <button
                  type="button"
                  onClick={handleCategorize}
                  disabled={!isAIAvailable || isLoading || !formData.title.trim()}
                  className="px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  {categorize.isPending ? (
                    <span className="animate-spin h-4 w-4 border-2 border-green-500 border-t-transparent rounded-full"></span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                  )}
                  Re-categorize
                </button>
              </div>

              {aiReasoning && (
                <p className="mt-2 text-xs text-gray-500 italic bg-gray-50 p-2 rounded">
                  AI: {aiReasoning}
                </p>
              )}
            </div>
          )}

          {/* Suggested Subtasks */}
          {suggestedSubtasks.length > 0 && (
            <div className="border rounded-lg p-3 bg-purple-50">
              <h4 className="text-sm font-medium text-purple-800 mb-2">
                Suggested Subtasks
              </h4>
              <div className="space-y-2">
                {suggestedSubtasks.map((subtask, index) => (
                  <label
                    key={index}
                    className="flex items-start gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={subtask.selected}
                      onChange={() => toggleSubtask(index)}
                      className="mt-1 rounded"
                    />
                    <div>
                      <span className="text-sm font-medium">{subtask.title}</span>
                      {subtask.description && (
                        <p className="text-xs text-gray-600">{subtask.description}</p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createTask.isPending || updateTask.isPending || !formData.listId}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {createTask.isPending || updateTask.isPending ? 'Saving...' : isEditing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
