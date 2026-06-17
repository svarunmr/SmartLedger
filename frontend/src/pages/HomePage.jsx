import React, { useMemo, useState, useEffect } from "react";

import PageLayout from "../layouts/PageLayout";
import { useAuth } from "../AuthContext";

import DashboardHeader from "../components/dashboard/DashboardHeader";
import StatsCards from "../components/dashboard/StatsCards";
import SpendingChart from "../components/dashboard/SpendingChart";
import AIInsights from "../components/dashboard/AIInsights";
import QuickActions from "../components/dashboard/QuickActions";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import ReceiptScanner from "../components/dashboard/ReceiptScanner";
import ExpenseBreakdown from "../components/dashboard/ExpenseBreakdown";
import FinancialBrief from "../components/dashboard/FinancialBrief";

import { getFinancialInsights } from "../services/aiService";
import useFinancialSnapshot from "../hooks/useFinancialSnapshot";
import { SPENDING_CATEGORIES } from "../utils/helpers";

const buildSpendingChartData = (transactions = []) => {
  const dailyTotals = {};

  transactions.forEach((transaction) => {
    const category = transaction.category?.toLowerCase();

    if (!SPENDING_CATEGORIES.has(category)) return;

    const date = transaction.date || "Unknown";
    dailyTotals[date] =
      (dailyTotals[date] || 0) +
      Number(transaction.amount || 0);
  });

  return Object.entries(dailyTotals)
    .map(([date, expenses]) => ({
      month: date,
      expenses,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
};

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    totals: {},
    analysis: {},
    portfolioSummary: {},
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const financialSnapshot = useFinancialSnapshot({
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        const now = new Date();
        const analysisResult = await Promise.allSettled([
          getFinancialInsights(
            now.getMonth() + 1,
            now.getFullYear()
          ),
        ]);

        const analysisData =
          analysisResult[0].status === "fulfilled"
            ? analysisResult[0].value
            : {
                overview:
                  "Add a Gemini API key to enable AI financial analysis. Cash flow and portfolio data are still available.",
              };

        setDashboardData({
          analysis: analysisData || {},
          portfolioSummary: financialSnapshot.portfolioSummary,
        });
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.message ||
            "Failed to load dashboard data"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isAuthenticated]);

  const dashboardTransactions = financialSnapshot.transactions || [];
  const chartData = useMemo(
    () => buildSpendingChartData(dashboardTransactions),
    [dashboardTransactions]
  );

  if (!isAuthenticated) {
    return (
      <PageLayout
        title="Dashboard"
        subtitle="Monitor your finances, analytics, and AI insights."
      >
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
          Please login to view your dashboard.
        </div>
      </PageLayout>
    );
  }

  if (loading && financialSnapshot.loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 mt-4">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <PageLayout
        title="Dashboard"
        subtitle="Monitor your finances, analytics, and AI insights."
      >
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
          {error}
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="Dashboard"
      subtitle="Monitor your finances, analytics, and AI insights."
    >
      {/* HEADER */}
      <DashboardHeader analysis={dashboardData?.analysis} />

      <FinancialBrief
        loading={financialSnapshot.loading}
        snapshot={financialSnapshot.snapshot}
      />

      {/* STATS */}
      <StatsCards
        totals={financialSnapshot.totals || dashboardData?.totals}
        portfolioSummary={
          financialSnapshot.portfolioSummary ||
          dashboardData?.portfolioSummary
        }
      />

      {/* MAIN ANALYTICS */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <SpendingChart chartData={chartData} />
        </div>

        <AIInsights analysis={dashboardData?.analysis} />
      </div>

      {/* SECONDARY ANALYTICS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ExpenseBreakdown
          transactions={dashboardTransactions}
        />

        <RecentTransactions
          transactions={dashboardTransactions}
        />
      </div>

      {/* OCR SCANNER */}
      <ReceiptScanner />

      {/* QUICK ACTIONS */}
      <QuickActions />
    </PageLayout>
  );
};

export default HomePage;
