import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const queryKeys = {
  financialSnapshot: (month, year) => [
    'financial-snapshot',
    month,
    year,
  ],
  portfolio: ['portfolio'],
  transactions: (params = {}) => ['transactions', params],
  sipPlans: ['sip-plans'],
  recommendationSessions: ['recommendation-sessions'],
};

export const invalidateFinancialQueries = () => {
  queryClient.invalidateQueries({
    predicate: (query) =>
      [
        'financial-snapshot',
        'portfolio',
        'transactions',
        'sip-plans',
        'recommendation-sessions',
      ].includes(query.queryKey[0]),
  });
};
