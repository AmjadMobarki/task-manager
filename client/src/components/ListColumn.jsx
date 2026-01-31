import { useState } from 'react';
import { useUpdateList, useDeleteList } from '../hooks/useBoards';
import { useCreateTask } from '../hooks/useTasks';
import TaskCard from './TaskCard';

export default function ListColumn({
  list,
  onEditTask,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  draggedTask,
  dragOverListId
}) {
  const updateList = useUpdateList();
  const deleteList = useDeleteList();
  const createTask = useCreateTask();

  const [isEditing, setIsEditing] = useState(false);
  const [listName, setListName] = useState(list.name);
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');

  const handleUpdateName = async () => {
    if (listName.trim() && listName !== list.name) {
      try {
        await updateList.mutateAsync({ id: list.id, data: { name: listName.trim() } });
      } catch (error) {
        console.error('Failed to update list:', error);
        setListName(list.name);
      }
    }
    setIsEditing(false);
  };

  const handleDeleteList = async () => {
    if (confirm(`Delete "${list.name}" and all its cards?`)) {
      try {
        await deleteList.mutateAsync(list.id);
      } catch (error) {
        console.error('Failed to delete list:', error);
      }
    }
  };

  const handleAddCard = async () => {
    if (!newCardTitle.trim()) return;

    try {
      await createTask.mutateAsync({
        title: newCardTitle.trim(),
        listId: list.id,
        priority: 'MEDIUM'
      });
      setNewCardTitle('');
      setAddingCard(false);
    } catch (error) {
      console.error('Failed to create card:', error);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddCard();
    } else if (e.key === 'Escape') {
      setAddingCard(false);
      setNewCardTitle('');
    }
  };

  const handleNameKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleUpdateName();
    } else if (e.key === 'Escape') {
      setListName(list.name);
      setIsEditing(false);
    }
  };

  return (
    <div className="trello-column flex flex-col">
      {/* Column header */}
      <div className="px-3 py-2 flex items-center justify-between group">
        {isEditing ? (
          <input
            type="text"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            onBlur={handleUpdateName}
            onKeyDown={handleNameKeyDown}
            className="flex-1 font-semibold text-gray-700 text-sm bg-white border rounded px-2 py-1 focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
        ) : (
          <h3
            onClick={() => setIsEditing(true)}
            className="font-semibold text-gray-700 text-sm cursor-pointer hover:bg-gray-300 px-1 rounded"
          >
            {list.name}
          </h3>
        )}
        <div className="flex items-center gap-1">
          <span className="text-gray-500 text-sm">{list.tasks?.length || 0}</span>
          <button
            onClick={handleDeleteList}
            className="p-1 text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Cards container */}
      <div
        onDragOver={(e) => onDragOver(e, list.id)}
        onDrop={(e) => onDrop(e, list.id)}
        className={`flex-1 overflow-y-auto column-scroll px-2 pb-2 transition-colors min-h-[100px] ${
          dragOverListId === list.id ? 'bg-gray-300' : ''
        }`}
      >
        {list.tasks?.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={onEditTask}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            isDragging={draggedTask?.id === task.id}
          />
        ))}

        {list.tasks?.length === 0 && dragOverListId !== list.id && (
          <div className="text-center py-8 text-gray-400 text-sm">
            No cards
          </div>
        )}

        {dragOverListId === list.id && (
          <div className="h-20 border-2 border-dashed border-gray-400 rounded-lg bg-gray-300/50 flex items-center justify-center text-gray-500 text-sm mb-2">
            Drop here
          </div>
        )}
      </div>

      {/* Add card button/form */}
      <div className="px-2 pb-2">
        {addingCard ? (
          <div className="bg-white rounded-lg shadow-sm p-2">
            <textarea
              autoFocus
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter a title for this card..."
              className="w-full border-0 resize-none text-sm p-1 focus:outline-none focus:ring-0"
              rows={3}
            />
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={handleAddCard}
                disabled={!newCardTitle.trim() || createTask.isPending}
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {createTask.isPending ? 'Adding...' : 'Add card'}
              </button>
              <button
                onClick={() => {
                  setAddingCard(false);
                  setNewCardTitle('');
                }}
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
            onClick={() => setAddingCard(true)}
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
  );
}
