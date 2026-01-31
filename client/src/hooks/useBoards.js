import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { boardApi, listApi } from '../services/api';

export function useBoards() {
  return useQuery({
    queryKey: ['boards'],
    queryFn: boardApi.getAll
  });
}

export function useBoard(id) {
  return useQuery({
    queryKey: ['boards', id],
    queryFn: () => boardApi.getById(id),
    enabled: !!id
  });
}

export function useCreateBoard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: boardApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useUpdateBoard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => boardApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
      queryClient.invalidateQueries({ queryKey: ['boards', id] });
    }
  });
}

export function useDeleteBoard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: boardApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

// List hooks
export function useCreateList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: listApi.create,
    onSuccess: (newList) => {
      queryClient.invalidateQueries({ queryKey: ['boards', newList.boardId] });
    }
  });
}

export function useUpdateList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => listApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useDeleteList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: listApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useReorderLists() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ boardId, listIds }) => listApi.reorder(boardId, listIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}
