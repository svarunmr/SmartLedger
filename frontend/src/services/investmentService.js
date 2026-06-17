import apiClient from './apiClient';
import { invalidateFinancialQueries } from '../queryClient';

export const getRecommendations = async (recommendationData) => {
  const response = await apiClient.post(
    '/api/recommendations/',
    recommendationData
  );

  return response.data;
};

export const getBasicFundRecommendations = async (recommendationData) => {
  const response = await apiClient.post(
    '/api/mutual-funds/recommend/',
    recommendationData
  );

  return response.data;
};

export const optimizePortfolio = async (recommendedFunds) => {
  const response = await apiClient.post('/api/portfolio/optimize/', {
    recommended_funds: recommendedFunds,
  });

  return response.data;
};

export const getSipRecommendations = async (sipData) => {
  const response = await apiClient.post('/api/sip/recommend/', sipData);

  return response.data;
};

export const saveSIPPlan = async (planData) => {
  const response = await apiClient.post('/api/sip-plans/', planData);

  invalidateFinancialQueries();

  return response.data;
};

export const createSipPlan = saveSIPPlan;

export const getSIPPlans = async () => {
  const response = await apiClient.get('/api/sip-plans/');

  return response.data;
};

export const updateSIPPlan = async (id, planData) => {
  const response = await apiClient.patch(
    `/api/sip-plans/${id}/`,
    planData
  );

  invalidateFinancialQueries();

  return response.data;
};

export const deleteSIPPlan = async (id) => {
  const response = await apiClient.delete(`/api/sip-plans/${id}/`);

  invalidateFinancialQueries();

  return response.data;
};

export const saveRecommendationSession = async (sessionData) => {
  const response = await apiClient.post(
    '/api/recommendation-sessions/',
    sessionData
  );

  invalidateFinancialQueries();

  return response.data;
};

export const createRecommendationSession = saveRecommendationSession;

export const getRecommendationSessions = async () => {
  const response = await apiClient.get('/api/recommendation-sessions/');

  return response.data;
};

export const getRecommendationSession = async (id) => {
  const response = await apiClient.get(
    `/api/recommendation-sessions/${id}/`
  );

  return response.data;
};

export const deleteRecommendationSession = async (id) => {
  const response = await apiClient.delete(
    `/api/recommendation-sessions/${id}/`
  );

  invalidateFinancialQueries();

  return response.data;
};

export default {
  getRecommendations,
  getBasicFundRecommendations,
  optimizePortfolio,
  getSipRecommendations,
  saveSIPPlan,
  createSipPlan,
  getSIPPlans,
  updateSIPPlan,
  deleteSIPPlan,
  saveRecommendationSession,
  createRecommendationSession,
  getRecommendationSessions,
  getRecommendationSession,
  deleteRecommendationSession,
};
