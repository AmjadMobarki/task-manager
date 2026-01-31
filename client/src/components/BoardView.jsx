import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useBoard, useCreateList, useUpdateBoard } from '../hooks/useBoards';
import { useMoveTask } from '../hooks/useTasks';
import { memberApi } from '../services/api';
import { useQueryClient } from '@tanstack/react-query';
import ListColumn from './ListColumn';
import TaskForm from './TaskForm';
import TaskDetailModal from './TaskDetailModal';

export default function BoardView() {
  const { boardId } = useParams();
  const queryClient = useQueryClient();
  const { data: board, isLoading, error } = useBoard(boardId);
  const createList = useCreateList();
  const updateBoard = useUpdateBoard();
  const moveTask = useMoveTask();

  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [currentListId, setCurrentListId] = useState(null);
  const [draggedTask, setDraggedTask] = useState(null);
  const [dragOverListId, setDragOverListId] = useState(null);
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingBoardName, setEditingBoardName] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [memberError, setMemberError] = useState('');

  // Get board members (owner + members)
  const boardMembers = useMemo(() => {
    if (!board) return [];
    const members = [{ ...board.user, role: 'owner' }];
    board.members?.forEach(m => {
      members.push({ ...m.user, role: m.role });
    });
    return members;
  }, [board]);

  // Filter tasks based on search
  const filteredBoard = useMemo(() => {
    if (!board || !searchQuery.trim()) return board;

    const query = searchQuery.toLowerCase();
    return {
      ...board,
      lists: board.lists.map(list => ({
        ...list,
        tasks: list.tasks.filter(task =>
          task.title.toLowerCase().includes(query) ||
          task.description?.toLowerCase().includes(query) ||
          task.category?.toLowerCase().includes(query)
        )
      }))
    };
  }, [board, searchQuery]);

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setDragOverListId(null);
  };

  const handleDragOver = (e, listId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverListId(listId);
  };

  const handleDrop = async (e, targetListId) => {
    e.preventDefault();
    setDragOverListId(null);

    if (!draggedTask) return;

    const targetList = board.lists.find(l => l.id === targetListId);
    const position = targetList?.tasks?.length || 0;

    try {
      await moveTask.mutateAsync({
        id: draggedTask.id,
        listId: targetListId,
        position
      });
    } catch (error) {
      console.error('Failed to move task:', error);
    }

    setDraggedTask(null);
  };

  const handleEditTask = (task) => {
    setSelectedTask(task);
  };

  const handleNewTask = (listId) => {
    setCurrentListId(listId);
    setShowTaskForm(true);
  };

  const handleCloseTaskForm = () => {
    setShowTaskForm(false);
    setCurrentListId(null);
  };

  const handleCloseTaskDetail = () => {
    setSelectedTask(null);
  };

  const handleAddList = async () => {
    if (!newListName.trim()) return;

    try {
      await createList.mutateAsync({
        name: newListName.trim(),
        boardId: board.id
      });
      setNewListName('');
      setAddingList(false);
    } catch (error) {
      console.error('Failed to create list:', error);
    }
  };

  const handleUpdateBoardName = async () => {
    if (boardName.trim() && boardName !== board.name) {
      try {
        await updateBoard.mutateAsync({ id: board.id, data: { name: boardName.trim() } });
      } catch (error) {
        console.error('Failed to update board:', error);
        setBoardName(board.name);
      }
    }
    setEditingBoardName(false);
  };

  const handleAddMember = async () => {
    if (!newMemberEmail.trim()) return;
    setMemberError('');

    try {
      await memberApi.addBoardMember(board.id, newMemberEmail.trim());
      queryClient.invalidateQueries({ queryKey: ['boards', board.id] });
      setNewMemberEmail('');
    } catch (error) {
      setMemberError(error.message);
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await memberApi.removeBoardMember(board.id, userId);
      queryClient.invalidateQueries({ queryKey: ['boards', board.id] });
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="bg-white rounded-lg p-6 shadow-lg text-center">
          <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-700">Board not found</p>
          <Link to="/" className="text-blue-600 hover:underline text-sm mt-2 block">
            Back to boards
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-[calc(100vh-64px)] flex flex-col"
      style={{ backgroundColor: board.color || '#0079bf' }}
    >
      {/* Board header */}
      <div className="px-4 py-3 flex items-center gap-4">
        <Link
          to="/"
          className="p-2 rounded bg-white/20 hover:bg-white/30 text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>

        {editingBoardName ? (
          <input
            type="text"
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            onBlur={handleUpdateBoardName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleUpdateBoardName();
              if (e.key === 'Escape') {
                setBoardName(board.name);
                setEditingBoardName(false);
              }
            }}
            className="text-lg font-bold bg-white rounded px-2 py-1"
            autoFocus
          />
        ) : (
          <h1
            onClick={() => {
              setBoardName(board.name);
              setEditingBoardName(true);
            }}
            className="text-lg font-bold text-white cursor-pointer hover:bg-white/20 px-2 py-1 rounded"
          >
            {board.name}
          </h1>
        )}

        {/* Members */}
        <div className="flex items-center gap-2 ml-4">
          <div className="flex -space-x-2">
            {boardMembers.slice(0, 5).map(member => (
              <div
                key={member.id}
                className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-medium border-2 border-white"
                title={`${member.name} (${member.role})`}
              >
                {member.name?.charAt(0).toUpperCase()}
              </div>
            ))}
            {boardMembers.length > 5 && (
              <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center text-white text-sm font-medium border-2 border-white">
                +{boardMembers.length - 5}
              </div>
            )}
          </div>
          <button
            onClick={() => setShowMemberModal(true)}
            className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded text-sm"
          >
            Share
          </button>
        </div>

        {/* Search */}
        <div className="relative ml-auto">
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
      </div>

      {/* Board content */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 pb-4">
        <div className="flex gap-4 h-full">
          {filteredBoard?.lists?.map((list) => (
            <ListColumn
              key={list.id}
              list={list}
              onEditTask={handleEditTask}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              draggedTask={draggedTask}
              dragOverListId={dragOverListId}
            />
          ))}

          {/* Add list */}
          <div className="w-72 shrink-0">
            {addingList ? (
              <div className="bg-gray-200 rounded-lg p-2">
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddList();
                    if (e.key === 'Escape') {
                      setAddingList(false);
                      setNewListName('');
                    }
                  }}
                  placeholder="Enter list name..."
                  className="w-full border rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
                <div className="flex items-center gap-2 mt-2">
                  <button
                    onClick={handleAddList}
                    disabled={!newListName.trim() || createList.isPending}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {createList.isPending ? 'Adding...' : 'Add list'}
                  </button>
                  <button
                    onClick={() => {
                      setAddingList(false);
                      setNewListName('');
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
                onClick={() => setAddingList(true)}
                className="w-full flex items-center gap-2 px-3 py-3 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add another list
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Task Form Modal (for new tasks) */}
      {showTaskForm && (
        <TaskForm
          listId={currentListId}
          lists={board?.lists || []}
          onClose={handleCloseTaskForm}
        />
      )}

      {/* Task Detail Modal (for editing existing tasks) */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          lists={board?.lists || []}
          boardMembers={boardMembers}
          onClose={handleCloseTaskDetail}
        />
      )}

      {/* Member Modal */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">Board Members</h3>
              <button
                onClick={() => {
                  setShowMemberModal(false);
                  setMemberError('');
                  setNewMemberEmail('');
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4">
              {/* Add member */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Add member by email
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="flex-1 border rounded px-3 py-2 text-sm"
                  />
                  <button
                    onClick={handleAddMember}
                    className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                  >
                    Add
                  </button>
                </div>
                {memberError && (
                  <p className="text-red-500 text-sm mt-1">{memberError}</p>
                )}
              </div>

              {/* Member list */}
              <div className="space-y-2">
                {boardMembers.map(member => (
                  <div key={member.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-medium">
                        {member.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{member.name}</p>
                        <p className="text-xs text-gray-500">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 capitalize">{member.role}</span>
                      {member.role !== 'owner' && (
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
