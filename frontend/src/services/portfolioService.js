import apiClient from './apiClient';
import { invalidateFinancialQueries } from '../queryClient';

export const getPortfolio = async () => {
  const response = await apiClient.get(
    '/api/portfolio/'
  );

  return response.data;
};

export const addPortfolioEntry =
  async (portfolioData) => {
    const response = await apiClient.post(
      '/api/portfolio/',
      portfolioData
    );

    invalidateFinancialQueries();

    return response.data;
  };

export const purchasePortfolioFund =
  async (portfolioData) => {
    const response = await apiClient.post(
      '/api/portfolio/purchase/',
      portfolioData
    );

    invalidateFinancialQueries();

    return response.data;
  };

export const updatePortfolioEntry =
  async (id, portfolioData) => {
    const response = await apiClient.patch(
      `/api/portfolio/${id}/`,
      portfolioData
    );

    invalidateFinancialQueries();

    return response.data;
  };

export const sellPortfolioEntry =
  async (id, sellData) => {
    const response = await apiClient.post(
      `/api/portfolio/${id}/sell/`,
      sellData
    );

    invalidateFinancialQueries();

    return response.data;
  };

export const getPortfolioSales = async () => {
  const response = await apiClient.get(
    '/api/portfolio/sales/'
  );

  return response.data;
};

export const deletePortfolioEntry =
  async (id, options = {}) => {
    const params = options.deleteLinkedTransaction
      ? {
          delete_linked_transaction: true,
        }
      : {};

    const response = await apiClient.delete(
      `/api/portfolio/${id}/`,
      {
        params,
      }
    );

    invalidateFinancialQueries();

    return response.data;
  };

export const optimizePortfolio =
  async (recommendedFunds) => {
    const response = await apiClient.post(
      '/api/portfolio/optimize/',
      {
        recommended_funds: recommendedFunds,
      }
    );

    return response.data;
  };
