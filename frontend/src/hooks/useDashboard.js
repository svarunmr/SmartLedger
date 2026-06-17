import { useEffect, useState } from "react";

import {
  getTransactions,
} from "../services/transactionService";

import {
  getFinancialAnalysis,
} from "../services/analyticsService";

export const useDashboard = () => {

  const [dashboardData, setDashboardData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  useEffect(() => {

    fetchDashboardData();

  }, []);

  const fetchDashboardData = async () => {

    try {

      setLoading(true);

      const now = new Date();

      const month = now.getMonth() + 1;

      const year = now.getFullYear();

      const [
        transactions,
        analysis
      ] = await Promise.all([

        getTransactions(),

        getFinancialAnalysis(
          month,
          year
        ),
      ]);

      const totals =
        transactions.totals || {};

      const monthlyData =
        transactions.results || [];

      const chartData =
        generateChartData(monthlyData);

      setDashboardData({

        totals,

        analysis,

        chartData,

        transactions: monthlyData,
      });

    } catch (err) {

      console.error(err);

      setError(
        "Failed to load dashboard data."
      );

    } finally {

      setLoading(false);
    }
  };

  return {
    dashboardData,
    loading,
    error,
  };
};

const generateChartData = (
  transactions
) => {

  const monthlyMap = {};

  transactions.forEach((tx) => {

    const month =
      new Date(tx.date)
        .toLocaleString(
          "default",
          { month: "short" }
        );

    if (!monthlyMap[month]) {
      monthlyMap[month] = 0;
    }

    if (tx.category !== "income") {

      monthlyMap[month] +=
        Number(tx.amount);
    }
  });

  return Object.entries(monthlyMap)
    .map(([month, expenses]) => ({
      month,
      expenses,
    }));
};