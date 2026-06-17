import apiClient from './apiClient';

export const getFinancialSnapshot = async (params = {}) => {
  const response = await apiClient.get('/api/financial-snapshot/', {
    params,
  });

  return response.data;
};

export default {
  getFinancialSnapshot,
};
