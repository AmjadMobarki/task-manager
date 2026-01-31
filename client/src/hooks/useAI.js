import { useQuery, useMutation } from '@tanstack/react-query';
import { aiApi } from '../services/api';

export function useAIHealth() {
  return useQuery({
    queryKey: ['ai-health'],
    queryFn: aiApi.checkHealth,
    refetchInterval: 30000
  });
}

export function useBreakdown() {
  return useMutation({
    mutationFn: ({ title, description }) => aiApi.breakdown(title, description)
  });
}

export function usePrioritize() {
  return useMutation({
    mutationFn: ({ title, description }) => aiApi.prioritize(title, description)
  });
}

export function useCategorize() {
  return useMutation({
    mutationFn: ({ title, description }) => aiApi.categorize(title, description)
  });
}
