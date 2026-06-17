import apiClient from "./apiClient";
import { invalidateFinancialQueries } from "../queryClient";

// ==============================
// GET ALL TRANSACTIONS
// ==============================

export const getTransactions =
  async (params = {}) => {

    const response =
      await apiClient.get(
        "/api/transactions/",
        {
          params,
        }
      );

    return response.data;
  };

// ==============================
// CREATE TRANSACTION
// ==============================

export const createTransaction =
  async (data) => {

    const response =
      await apiClient.post(
        "/api/transactions/",
        data
      );

    invalidateFinancialQueries();

    return response.data;
  };

// ==============================
// UPDATE TRANSACTION
// ==============================

export const updateTransaction =
  async (id, data) => {

    const response =
      await apiClient.patch(
        `/api/transactions/${id}/`,
        data
      );

    invalidateFinancialQueries();

    return response.data;
  };

// ==============================
// DELETE TRANSACTION
// ==============================

export const deleteTransaction =
  async (id) => {

    const response =
      await apiClient.delete(
        `/api/transactions/${id}/`
      );

    invalidateFinancialQueries();

    return response.data;
  };

// ==============================
// OCR RECEIPT SCAN
// ==============================

export const parseTransactionsFromImage =
  async (file) => {

    const formData =
      new FormData();

    formData.append(
      "image",
      file
    );

    const response =
      await apiClient.post(
        "/api/image-to-transaction/",
        formData,
        {
          timeout: 15000,
        }
      );

    return response.data;
  };

export const previewTransactionsFromImage =
  async (file) => {

    const formData =
      new FormData();

    formData.append(
      "image",
      file
    );

    const response =
      await apiClient.post(
        "/api/image-to-transaction/preview/",
        formData,
        {
          timeout: 15000,
        }
      );

    invalidateFinancialQueries();

    return response.data;
  };

export const commitReceiptTransactions =
  async (drafts) => {

    const response =
      await apiClient.post(
        "/api/image-to-transaction/commit/",
        {
          transactions: drafts,
        }
      );

    invalidateFinancialQueries();

    return response.data;
  };

// ==============================
// DOWNLOAD PDF
// ==============================

export const downloadTransactionsPDF =
  async (year, month) => {

    return await apiClient.get(
      "/api/transactions/pdf/download/",
      {
        params: {
          year,
          month,
        },

        responseType: "blob",
      }
    );
  };
