import { useMutation, useQueryClient } from '@tanstack/react-query';
import { taskApi } from '../services/api';

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: taskApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => taskApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: taskApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useMoveTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, listId, position }) => taskApi.move(id, listId, position),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useReorderTasks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, taskIds }) => taskApi.reorder(listId, taskIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    }
  });
}

export function useCategories() {
  const queryClient = useQueryClient();
  // Categories are now managed differently, but we can still fetch them
  return {
    data: [],
    isLoading: false
  };
}
