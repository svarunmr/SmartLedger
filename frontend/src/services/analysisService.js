import apiClient from './apiClient';

export const getFinancialAnalysis = async (month, year) => {
  const response = await apiClient.get('/api/analysis/', {
    params: {
      month,
      year,
    },
  });

  return response.data;
};

export const getFinancialInsights = getFinancialAnalysis;

export default {
  getFinancialAnalysis,
  getFinancialInsights,
};
