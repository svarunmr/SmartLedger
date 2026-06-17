import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFinancialSnapshot } from '../services/snapshotService';
import { getPortfolio } from '../services/portfolioService';
import { getTransactions } from '../services/transactionService';
import { queryKeys } from '../queryClient';
import { getApiErrorMessage } from '../utils/apiError';

const emptySnapshot = (month, year) => ({
  period: {
    month,
    year,
  },
  cash_flow: {
    income: 0,
    spending: 0,
    investments: 0,
    investment_returns: 0,
    savings: 0,
    tax: 0,
    transfers: 0,
    net_cash_flow: 0,
    investable_surplus: 0,
    savings_rate: 0,
    active_sip_amount: 0,
  },
  portfolio: {
    invested_amount: 0,
    current_value: 0,
    unrealized_gain: 0,
    unrealized_gain_percent: 0,
    holdings_count: 0,
  },
  realized_gains: {
    sale_value: 0,
    cost_basis: 0,
    realized_gain: 0,
    sales_count: 0,
  },
  financial_health: {
    score: 0,
    status: 'Needs data',
    risk_flags: [],
    positive_signals: [],
  },
  next_best_actions: [],
});

const normalizePortfolio = (data) =>
  Array.isArray(data) ? data : data?.data || [];

const getMonthBounds = (month, year) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);

  return {
    date_after: start.toISOString().slice(0, 10),
    date_before: end.toISOString().slice(0, 10),
  };
};

export const useFinancialSnapshot = ({
  month = new Date().getMonth() + 1,
  year = new Date().getFullYear(),
  enabled = true,
} = {}) => {
  const bounds = useMemo(
    () => getMonthBounds(month, year),
    [month, year]
  );

  const snapshotQuery = useQuery({
    queryKey: queryKeys.financialSnapshot(month, year),
    enabled,
    queryFn: async () => {
      const snapshotData = await getFinancialSnapshot({
        month,
        year,
      });

      const [transactionResult, portfolioResult] =
        await Promise.allSettled([
          getTransactions({
            ...bounds,
            page: 1,
            page_size: 100,
          }),
          getPortfolio(),
        ]);

      const txData =
        transactionResult.status === 'fulfilled'
          ? transactionResult.value
          : {};
      const portfolioData =
        portfolioResult.status === 'fulfilled'
          ? portfolioResult.value
          : [];

      return {
        snapshot: snapshotData || emptySnapshot(month, year),
        transactions: txData?.results || [],
        portfolioEntries: normalizePortfolio(portfolioData),
        totalTransactions: txData?.totals?.total_transactions || 0,
      };
    },
  });

  const snapshot = snapshotQuery.data?.snapshot ||
    emptySnapshot(month, year);
  const transactions = snapshotQuery.data?.transactions || [];
  const portfolioEntries = snapshotQuery.data?.portfolioEntries || [];
  const totals = {
    total_income: snapshot.cash_flow.income || 0,
    total_expenses:
      (snapshot.cash_flow.spending || 0) +
      (snapshot.cash_flow.investments || 0) +
      (snapshot.cash_flow.savings || 0) +
      (snapshot.cash_flow.tax || 0) +
      (snapshot.cash_flow.transfers || 0),
    net_amount: snapshot.cash_flow.net_cash_flow || 0,
    total_transactions:
      snapshotQuery.data?.totalTransactions || 0,
    total_spending: snapshot.cash_flow.spending || 0,
    spending_by_category:
      snapshot.cash_flow.spending_by_category || [],
    total_investments: snapshot.cash_flow.investments || 0,
    total_investment_returns:
      snapshot.cash_flow.investment_returns || 0,
    total_savings: snapshot.cash_flow.savings || 0,
    total_tax: snapshot.cash_flow.tax || 0,
    total_transfers: snapshot.cash_flow.transfers || 0,
    wealth_building_amount:
      (snapshot.cash_flow.investments || 0) +
      (snapshot.cash_flow.savings || 0),
    net_cash_flow: snapshot.cash_flow.net_cash_flow || 0,
  };

  const monthlyIncome = Number(snapshot.cash_flow.income || 0);
  const monthlyExpenses = Number(snapshot.cash_flow.spending || 0);
  const availableCash = Number(
    snapshot.cash_flow.net_cash_flow || 0
  );
  const investableSurplus = Number(
    snapshot.cash_flow.investable_surplus || 0
  );
  const suggestedSip = Math.max(
    investableSurplus > 0 ? 1000 : 0,
    Math.round(
      Math.max(snapshot.cash_flow.investable_surplus || 0, 0) *
        0.25 /
        500
    ) * 500
  );
  const portfolioSummary = {
    invested: snapshot.portfolio.invested_amount || 0,
    current: snapshot.portfolio.current_value || 0,
    gain: snapshot.portfolio.unrealized_gain || 0,
  };

  return {
    snapshot,
    totals,
    transactions,
    portfolio: portfolioEntries,
    portfolioSummary,
    realizedGains: snapshot.realized_gains || {
      sale_value: 0,
      cost_basis: 0,
      realized_gain: 0,
      sales_count: 0,
    },
    month,
    year,
    monthlyIncome,
    monthlyExpenses,
    availableCash,
    investableSurplus,
    activeSipAmount:
      Number(snapshot.cash_flow.active_sip_amount || 0),
    suggestedSip,
    savingsRate: snapshot.cash_flow.savings_rate || 0,
    loading: snapshotQuery.isLoading || snapshotQuery.isFetching,
    error: snapshotQuery.error
      ? getApiErrorMessage(
          snapshotQuery.error,
          'Unable to load financial snapshot'
        )
      : '',
    refresh: snapshotQuery.refetch,
  };
};

export default useFinancialSnapshot;
