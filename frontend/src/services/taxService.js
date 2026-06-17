import apiClient from './apiClient';
import { getFinancialAnalysis } from './analysisService';

export const calculateCapitalGains = async (capitalGainsData) => {
  const response = await apiClient.post(
    '/api/capital-gains/',
    capitalGainsData
  );

  return response.data;
};

export const getTaxPlanningAnalysis = getFinancialAnalysis;

export default {
  calculateCapitalGains,
  getTaxPlanningAnalysis,
};
