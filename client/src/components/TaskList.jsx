import { useState, useMemo } from 'react';
import { useTasks, useUpdateTask, useCreateTask } from '../hooks/useTasks';
import TaskCard from './TaskCard';

export default function TaskList({ onEditTask }) {
  const { data: tasks, isLoading, error } = useTasks();
  const updateTask = useUpdateTask();
  const createTask = useCreateTask();
  const [draggedTask, setDraggedTask] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [addingToColumn, setAddingToColumn] = useState(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    if (!searchQuery.trim()) return tasks;

    const query = searchQuery.toLowerCase();
    return tasks.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.category?.toLowerCase().includes(query)
    );
  }, [tasks, searchQuery]);

  const groupedTasks = useMemo(() => {
    const groups = {
      TODO: [],
      IN_PROGRESS: [],
      COMPLETED: []
    };
    filteredTasks.forEach(task => {
      groups[task.status].push(task);
    });
    return groups;
  }, [filteredTasks]);

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragEnd = (e) => {
    setDraggedTask(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e, status) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = (e, newStatus) => {
    e.preventDefault();
    setDragOverColumn(null);

    if (draggedTask && draggedTask.status !== newStatus) {
      updateTask.mutate({
        id: draggedTask.id,
        data: { status: newStatus }
      });
    }
    setDraggedTask(null);
  };

  const handleAddCard = (status) => {
    setAddingToColumn(status);
    setNewCardTitle('');
  };

  const handleCancelAdd = () => {
    setAddingToColumn(null);
    setNewCardTitle('');
  };

  const handleSubmitCard = async (status) => {
    if (!newCardTitle.trim()) return;

    try {
      await createTask.mutateAsync({
        title: newCardTitle.trim(),
        status: status,
        priority: 'MEDIUM'
      });
      setNewCardTitle('');
      setAddingToColumn(null);
    } catch (error) {
      console.error('Failed to create card:', error);
    }
  };

  const handleKeyDown = (e, status) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmitCard(status);
    } else if (e.key === 'Escape') {
      handleCancelAdd();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)]">
        <div className="bg-white rounded-lg p-6 shadow-lg text-center">
          <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-700">Failed to load tasks</p>
          <p className="text-sm text-gray-500 mt-1">Make sure the server is running</p>
        </div>
      </div>
    );
  }

  const columns = [
    { status: 'TODO', label: 'To Do' },
    { status: 'IN_PROGRESS', label: 'In Progress' },
    { status: 'COMPLETED', label: 'Done' }
  ];

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* Search bar */}
      <div className="px-4 py-2 flex items-center gap-4">
        <div className="relative">
          <input
            type="text"
            placeholder="Search cards..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-white/20 text-white placeholder-white/70 border-0 rounded px-3 py-1.5 text-sm w-64 focus:bg-white focus:text-gray-900 focus:placeholder-gray-400 transition-colors"
          />
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        {searchQuery && (
          <span className="text-white/80 text-sm">
            {filteredTasks.length} cards found
          </span>
        )}
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 pb-4">
        <div className="flex gap-4 h-full">
          {columns.map(({ status, label }) => (
            <div
              key={status}
              className="trello-column flex flex-col"
            >
              {/* Column header */}
              <div className="px-3 py-2 flex items-center justify-between">
                <h3 className="font-semibold text-gray-700 text-sm">
                  {label}
                </h3>
                <span className="text-gray-500 text-sm">
                  {groupedTasks[status].length}
                </span>
              </div>

              {/* Cards container */}
              <div
                onDragOver={(e) => handleDragOver(e, status)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, status)}
                className={`flex-1 overflow-y-auto column-scroll px-2 pb-2 transition-colors ${
                  dragOverColumn === status ? 'bg-gray-300' : ''
                }`}
              >
                {groupedTasks[status].map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={onEditTask}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    isDragging={draggedTask?.id === task.id}
                  />
                ))}

                {groupedTasks[status].length === 0 && dragOverColumn !== status && (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    No cards
                  </div>
                )}

                {dragOverColumn === status && (
                  <div className="h-20 border-2 border-dashed border-gray-400 rounded-lg bg-gray-300/50 flex items-center justify-center text-gray-500 text-sm mb-2">
                    Drop here
                  </div>
                )}
              </div>

              {/* Add card button/form */}
              <div className="px-2 pb-2">
                {addingToColumn === status ? (
                  <div className="bg-white rounded-lg shadow-sm p-2">
                    <textarea
                      autoFocus
                      value={newCardTitle}
                      onChange={(e) => setNewCardTitle(e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, status)}
                      placeholder="Enter a title for this card..."
                      className="w-full border-0 resize-none text-sm p-1 focus:outline-none focus:ring-0"
                      rows={3}
                    />
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => handleSubmitCard(status)}
                        disabled={!newCardTitle.trim() || createTask.isPending}
                        className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        {createTask.isPending ? 'Adding...' : 'Add card'}
                      </button>
                      <button
                        onClick={handleCancelAdd}
                        className="p-1.5 text-gray-500 hover:text-gray-700"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => handleAddCard(status)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-gray-600 hover:bg-gray-300 rounded-lg transition-colors text-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add a card
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
