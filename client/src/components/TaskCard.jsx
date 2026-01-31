import { useState } from 'react';
import { useDeleteTask } from '../hooks/useTasks';

const priorityColors = {
  LOW: 'bg-green-500',
  MEDIUM: 'bg-yellow-500',
  HIGH: 'bg-orange-500',
  URGENT: 'bg-red-500'
};

const labelColors = [
  'bg-green-500',
  'bg-yellow-500',
  'bg-orange-500',
  'bg-red-500',
  'bg-purple-500',
  'bg-blue-500'
];

export default function TaskCard({ task, onEdit, onDragStart, onDragEnd, isDragging }) {
  const [showActions, setShowActions] = useState(false);
  const deleteTask = useDeleteTask();

  const handleDelete = (e) => {
    e.stopPropagation();
    if (confirm('Delete this card?')) {
      deleteTask.mutate(task.id);
    }
  };

  const formatDate = (date) => {
    if (!date) return null;
    const d = new Date(date);
    const now = new Date();
    const isOverdue = d < now;
    return {
      text: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      isOverdue
    };
  };

  const dueDate = formatDate(task.dueDate);
  const assignees = task.assignees?.map(a => a.user) || [];

  // Calculate checklist progress
  const checklistProgress = task.checklists?.reduce((acc, checklist) => {
    const total = checklist.items?.length || 0;
    const completed = checklist.items?.filter(i => i.isCompleted).length || 0;
    return { total: acc.total + total, completed: acc.completed + completed };
  }, { total: 0, completed: 0 }) || { total: 0, completed: 0 };

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      onClick={() => onEdit(task)}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      className={`trello-card p-2 mb-2 ${isDragging ? 'dragging' : ''}`}
    >
      {/* Color labels */}
      <div className="flex gap-1 mb-2">
        <div className={`h-2 w-10 rounded-full ${priorityColors[task.priority]}`}></div>
        {task.category && (
          <div className={`h-2 w-10 rounded-full ${labelColors[task.category.length % labelColors.length]}`}></div>
        )}
      </div>

      {/* Title */}
      <p className="text-sm text-gray-800">
        {task.title}
      </p>

      {/* Badges */}
      <div className="flex items-center gap-2 mt-2 flex-wrap">
        {/* Due date */}
        {dueDate && (
          <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded ${
            dueDate.isOverdue
              ? 'bg-red-100 text-red-700'
              : 'bg-gray-100 text-gray-600'
          }`}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {dueDate.text}
          </span>
        )}

        {/* Description indicator */}
        {task.description && (
          <span className="text-gray-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
            </svg>
          </span>
        )}

        {/* Checklist progress */}
        {checklistProgress.total > 0 && (
          <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded ${
            checklistProgress.completed === checklistProgress.total
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-600'
          }`}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            {checklistProgress.completed}/{checklistProgress.total}
          </span>
        )}

        {/* Subtasks */}
        {task.subtasks && task.subtasks.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
            {task.subtasks.length}
          </span>
        )}

        {/* Category tag */}
        {task.category && (
          <span className="text-xs text-gray-500">
            {task.category}
          </span>
        )}
      </div>

      {/* Assignees */}
      {assignees.length > 0 && (
        <div className="flex items-center justify-end mt-2 -space-x-1">
          {assignees.slice(0, 3).map(user => (
            <div
              key={user.id}
              className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium border-2 border-white"
              title={user.name}
            >
              {user.name?.charAt(0).toUpperCase()}
            </div>
          ))}
          {assignees.length > 3 && (
            <div className="w-6 h-6 rounded-full bg-gray-400 flex items-center justify-center text-white text-xs font-medium border-2 border-white">
              +{assignees.length - 3}
            </div>
          )}
        </div>
      )}

      {/* Quick actions */}
      {showActions && (
        <div className="absolute top-1 right-1 flex gap-1">
          <button
            onClick={handleDelete}
            className="p-1 bg-white rounded shadow hover:bg-gray-100"
            title="Delete card"
          >
            <svg className="w-3 h-3 text-gray-400 hover:text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
