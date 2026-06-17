import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Loader2,
  PieChart,
  Sparkles,
} from 'lucide-react';
import PageLayout from '../layouts/PageLayout';
import {
  createRecommendationSession,
  deleteRecommendationSession,
  getRecommendationSessions,
  getRecommendations,
} from '../services/recommendationService';
import {
  optimizePortfolio,
  purchasePortfolioFund,
} from '../services/portfolioService';
import useFinancialSnapshot from '../hooks/useFinancialSnapshot';
import { useToast } from '../components/common/ToastProvider';
import { getApiErrorMessage } from '../utils/apiError';

const currency = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });

const percent = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });

const todayLocalISO = () => {
  const today = new Date();
  today.setMinutes(
    today.getMinutes() - today.getTimezoneOffset()
  );
  return today.toISOString().slice(0, 10);
};

const getFundName = (fund) =>
  fund?.scheme_name || fund?.fund_name || fund?.name || 'Unnamed Fund';

const getFundKey = (fund, index = 0) =>
  `${getFundName(fund) || 'fund'}-${fund?.category || 'category'}-${index}`;

const InvestmentPlanner = () => {
  const [form, setForm] = useState({
    user_age: 25,
    monthly_income: '',
    monthly_expenses: '',
    investment_horizon: 10,
    investment_goal: 'Wealth Creation',
    investment_type: 'SIP',
  });
  const [funds, setFunds] = useState([]);
  const [optimization, setOptimization] = useState(null);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [savingSession, setSavingSession] = useState(false);
  const [savedSessionId, setSavedSessionId] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [deletingSessionId, setDeletingSessionId] = useState(null);
  const [loadingFundId, setLoadingFundId] = useState('');
  const [manualLedgerFields, setManualLedgerFields] = useState({});
  const [sessionMessage, setSessionMessage] = useState('');
  const [error, setError] = useState('');
  const financialSnapshot = useFinancialSnapshot();
  const { notify } = useToast();

  const loadRecentSessions = async () => {
    try {
      const data = await getRecommendationSessions();
      setRecentSessions(Array.isArray(data) ? data.slice(0, 3) : []);
    } catch (err) {
      setRecentSessions([]);
      setError(getApiErrorMessage(err, 'Unable to load saved sessions'));
    }
  };

  useEffect(() => {
    if (!financialSnapshot.loading) {
      setForm((current) => ({
        ...current,
        monthly_income:
          manualLedgerFields.monthly_income
            ? current.monthly_income
            :
          Math.round(financialSnapshot.monthlyIncome),
        monthly_expenses:
          manualLedgerFields.monthly_expenses
            ? current.monthly_expenses
            :
          Math.round(financialSnapshot.monthlyExpenses),
      }));

      setInvestmentAmount((current) =>
        current || String(financialSnapshot.suggestedSip)
      );
    }
  }, [
    financialSnapshot.loading,
    financialSnapshot.monthlyIncome,
    financialSnapshot.monthlyExpenses,
    manualLedgerFields.monthly_income,
    manualLedgerFields.monthly_expenses,
  ]);

  useEffect(() => {
    loadRecentSessions();
  }, []);

  const savingsRate = useMemo(() => {
    const income = Number(form.monthly_income || 0);
    const expenses = Number(form.monthly_expenses || 0);

    if (!income) return 0;

    return Math.max(
      0,
      ((income - expenses) / income) * 100
    );
  }, [form.monthly_income, form.monthly_expenses]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === 'monthly_income' || name === 'monthly_expenses') {
      setManualLedgerFields((current) => ({
        ...current,
        [name]: true,
      }));
    }

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleRecommend = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setOptimization(null);
    setSavedSessionId(null);
    setSelectedSession(null);
    setSessionMessage('');

    try {
      const inputProfile = {
        user_age: Number(form.user_age),
        monthly_income: Number(form.monthly_income),
        monthly_expenses: Number(form.monthly_expenses),
        investment_horizon: Number(form.investment_horizon),
        investment_goal: form.investment_goal,
        investment_type: form.investment_type,
      };

      const data = await getRecommendations(inputProfile);

      if (data?.error) {
        throw new Error(data.error);
      }

      setFunds(Array.isArray(data) ? data : []);
    } catch (err) {
      setFunds([]);
      setError(
        err.response?.data?.non_field_errors?.[0] ||
          err.response?.data?.error ||
          err.message ||
          'Unable to generate recommendations'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRecommendationSession = async () => {
    if (!funds.length || savedSessionId) return;

    setSavingSession(true);
    setError('');
    setSessionMessage('');

    try {
      const session = await createRecommendationSession({
        input_profile: {
          user_age: Number(form.user_age),
          monthly_income: Number(form.monthly_income),
          monthly_expenses: Number(form.monthly_expenses),
          investment_horizon: Number(form.investment_horizon),
          investment_goal: form.investment_goal,
          investment_type: form.investment_type,
          optimization,
        },
        output_recommendations: funds,
        score_version: 'v1',
      });

      setSavedSessionId(session.id);
      setSessionMessage('Recommendation session saved.');
      notify('Recommendation session saved.', 'success');
      await loadRecentSessions();
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        'Unable to save recommendation session'
      );
      setError(message);
      notify(message, 'error');
    } finally {
      setSavingSession(false);
    }
  };

  const handleOptimize = async () => {
    if (!funds.length) return;
    setOptimizing(true);
    setError('');

    try {
      const result = await optimizePortfolio(
        funds.map((fund) => ({
          scheme_name: getFundName(fund),
          returns_3yr: Number(fund.returns_3yr || 0),
          sd: Number(fund.sd || 1),
        }))
      );

      const allocation = Array.isArray(result?.allocation)
        ? result.allocation
        : [];
      const totalAllocation = allocation.reduce(
        (sum, item) => sum + Number(item.allocation_percent || 0),
        0
      );

      setOptimization({
        ...result,
        allocation,
        totalAllocation,
      });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Unable to optimize portfolio'
      );
    } finally {
      setOptimizing(false);
    }
  };

  const handleLoadSession = (session) => {
    const profile = session.input_profile || {};
    setForm((current) => ({
      ...current,
      user_age: profile.user_age ?? current.user_age,
      monthly_income: profile.monthly_income ?? current.monthly_income,
      monthly_expenses:
        profile.monthly_expenses ?? current.monthly_expenses,
      investment_horizon:
        profile.investment_horizon ?? current.investment_horizon,
      investment_goal:
        profile.investment_goal ?? current.investment_goal,
      investment_type:
        profile.investment_type ?? current.investment_type,
    }));
    setFunds(
      Array.isArray(session.output_recommendations)
        ? session.output_recommendations
        : []
    );
    setOptimization(null);
    if (profile.optimization) {
      setOptimization(profile.optimization);
    }
    setSavedSessionId(session.id);
    setSelectedSession(session);
    setSessionMessage('Saved recommendation session loaded.');
    notify('Saved recommendation session loaded.', 'success');
  };

  const handleDeleteSession = async (event, sessionId) => {
    event.stopPropagation();
    if (!window.confirm('Delete this saved recommendation session?')) {
      return;
    }
    setDeletingSessionId(sessionId);
    setError('');
    const previousSessions = recentSessions;
    setRecentSessions((current) =>
      current.filter((session) => session.id !== sessionId)
    );

    try {
      await deleteRecommendationSession(sessionId);
      if (savedSessionId === sessionId) {
        setSavedSessionId(null);
        setSelectedSession(null);
      }
      setSessionMessage('Recommendation session deleted.');
      notify('Recommendation session deleted.', 'success');
      await loadRecentSessions();
    } catch (err) {
      setRecentSessions(previousSessions);
      const message = getApiErrorMessage(
        err,
        'Unable to delete recommendation session'
      );
      setError(message);
      notify(message, 'error');
    } finally {
      setDeletingSessionId(null);
    }
  };

  const handleInvestInFund = async (fund, fundKey) => {
    const amount = Number(investmentAmount || 0);
    const fundName = getFundName(fund);
    const nav = Number(
      fund.NAV ||
        fund.nav ||
        fund.current_nav ||
        fund.latest_nav ||
        fund.price
    );

    if (!amount || amount <= 0) {
      setError('Enter an investment amount before adding a fund.');
      return;
    }

    if (!fundName) {
      setError('This recommendation is missing a fund name.');
      return;
    }

    setLoadingFundId(fundKey);
    setError('');

    try {
      await purchasePortfolioFund({
        scheme_name: fundName,
        units: nav && nav > 0 ? amount / nav : 1,
        invested_amount: amount,
        current_value: amount,
        purchase_date: todayLocalISO(),
        create_transaction: true,
      });

      await financialSnapshot.refresh();
      notify('Added to portfolio.', 'success');
      if (!nav || nav <= 0) {
        setSessionMessage(
          'Added to portfolio. NAV was unavailable, so units were set to 1; update holding details when NAV is known.'
        );
      }
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        'Unable to add recommended fund to portfolio'
      );
      setError(message);
      notify(message, 'error');
    } finally {
      setLoadingFundId('');
    }
  };

  return (
    <PageLayout
      title="Investment Planner"
      subtitle="Turn ledger cash flow into fund recommendations, then optimize portfolio allocation."
    >
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-500/25 bg-rose-500/10 p-4 text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {sessionMessage && (
        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-4 text-emerald-100">
          {sessionMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-sm text-zinc-500">This month income</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            INR {currency(financialSnapshot.monthlyIncome)}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-sm text-zinc-500">Consumption spending</p>
          <p className="mt-1 text-2xl font-semibold text-rose-200">
            INR {currency(financialSnapshot.monthlyExpenses)}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-4">
          <p className="text-sm text-cyan-100/80">Investable surplus</p>
          <p className="mt-1 text-2xl font-semibold text-cyan-200">
            INR {currency(financialSnapshot.investableSurplus)}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4">
          <p className="text-sm text-emerald-100/80">Portfolio value</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-200">
            INR {currency(financialSnapshot.portfolioSummary.current)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_1fr]">
        <form
          onSubmit={handleRecommend}
          className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-6"
        >
          <div className="mb-6 flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">
              Investor Profile
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-2 text-sm text-zinc-300">
              Age
              <input
                name="user_age"
                type="number"
                min="18"
                max="100"
                value={form.user_age}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              />
            </label>

            <label className="space-y-2 text-sm text-zinc-300">
              Horizon
              <input
                name="investment_horizon"
                type="number"
                min="1"
                max="50"
                value={form.investment_horizon}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              />
            </label>

            <label className="space-y-2 text-sm text-zinc-300">
              Monthly Income
              <input
                name="monthly_income"
                type="number"
                min="0"
                value={form.monthly_income}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              />
            </label>

            <label className="space-y-2 text-sm text-zinc-300">
              Monthly necessary spending
              <input
                name="monthly_expenses"
                type="number"
                min="0"
                value={form.monthly_expenses}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              />
            </label>

            <label className="space-y-2 text-sm text-zinc-300">
              Goal
              <select
                name="investment_goal"
                value={form.investment_goal}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              >
                <option>Wealth Creation</option>
                <option>Retirement</option>
                <option>Tax Saving</option>
                <option>Child Education</option>
              </select>
            </label>

            <label className="space-y-2 text-sm text-zinc-300">
              Type
              <select
                name="investment_type"
                value={form.investment_type}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              >
                <option>SIP</option>
                <option>Lumpsum</option>
              </select>
            </label>
          </div>

          <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
            <p className="text-sm text-zinc-400">Monthly savings rate</p>
            <p className="mt-1 text-2xl font-semibold text-cyan-300">
              {percent(savingsRate)}%
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              INR {currency(Number(form.monthly_income) - Number(form.monthly_expenses))} surplus before SIP commitments
            </p>
            {financialSnapshot.investableSurplus > 0 && (
              <p className="mt-2 text-xs text-cyan-200">
                Using ledger surplus after active SIP commitments from {financialSnapshot.month}/{financialSnapshot.year}.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-3 font-semibold text-zinc-950 transition hover:bg-cyan-300 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Scoring funds...' : 'Get Recommendations'}
          </button>
        </form>

        <div className="space-y-6">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Recommended Funds
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  {funds.length
                    ? `${funds.length} diversified funds returned`
                    : 'Run the recommender to populate this list'}
                </p>
                {selectedSession && (
                  <p className="mt-1 text-xs text-cyan-200">
                    Loaded saved session from {new Date(selectedSession.created_at).toLocaleDateString('en-IN')}.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleOptimize}
                disabled={!funds.length || optimizing}
                className="flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-50"
              >
                {optimizing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PieChart className="h-4 w-4" />
                )}
                Optimize
              </button>
              <button
                type="button"
                onClick={handleSaveRecommendationSession}
                disabled={!funds.length || savingSession || Boolean(savedSessionId)}
                className="flex items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-500/20 disabled:opacity-50"
              >
                {savingSession && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {savedSessionId ? 'Session Saved' : 'Save Session'}
              </button>
            </div>

            {funds.length > 0 && (
              <label className="mb-5 flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-zinc-300 sm:flex-row sm:items-center">
                Investment amount
                <input
                  type="number"
                  min="1"
                  value={investmentAmount}
                  onChange={(event) =>
                    setInvestmentAmount(event.target.value)
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white outline-none focus:border-cyan-400 sm:ml-auto sm:w-40"
                />
              </label>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {funds.map((fund, index) => {
                const fundKey = getFundKey(fund, index);
                const isAdding = loadingFundId === fundKey;
                return (
                <article
                  key={fundKey}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-white">
                        {getFundName(fund) || 'Recommended fund'}
                      </h3>
                      <p className="mt-1 text-sm text-zinc-500">
                        {fund.category} / {fund.sub_category}
                      </p>
                    </div>
                    <span className="rounded-md bg-cyan-400/10 px-2 py-1 text-xs font-semibold text-cyan-200">
                      Risk {fund.risk_level}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                    <div>
                      <p className="text-zinc-500">3Y return</p>
                      <p className="font-semibold text-emerald-300">
                        {percent(fund.expected_return ?? fund.returns_3yr)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Volatility</p>
                      <p className="font-semibold text-white">
                        {percent(fund.volatility ?? fund.sd)}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Expense</p>
                      <p className="font-semibold text-white">
                        {percent(fund.expense_ratio)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {fund.rating !== undefined && fund.rating !== null && (
                      <span className="rounded-md bg-zinc-800 px-2 py-1 text-zinc-300">
                        Rating {percent(fund.rating)}
                      </span>
                    )}
                    {fund.min_sip !== undefined && fund.min_sip !== null && (
                      <span className="rounded-md bg-zinc-800 px-2 py-1 text-zinc-300">
                        Min SIP INR {currency(fund.min_sip)}
                      </span>
                    )}
                    {!fund.fallback_used && fund.ai_available && (
                      <span className="rounded-md bg-cyan-500/10 px-2 py-1 text-cyan-200">
                        Powered by Gemini
                      </span>
                    )}
                    {fund.fallback_used && (
                      <span className="rounded-md bg-amber-500/10 px-2 py-1 text-amber-200">
                        Gemini unavailable. Deterministic explanation
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-sm leading-6 text-zinc-400">
                    {fund.ai_explanation ||
                      fund.recommendation_reason ||
                      'This recommendation is based on return, risk, volatility, and expense fit.'}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleInvestInFund(fund, fundKey)}
                    disabled={isAdding}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-500/20 disabled:opacity-50"
                  >
                    {isAdding && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {isAdding ? 'Adding...' : 'Add to Portfolio'}
                  </button>
                </article>
                );
              })}
            </div>
          </div>

          {recentSessions.length > 0 && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
              <h2 className="text-lg font-semibold text-white">
                Recent Saved Sessions
              </h2>
              <div className="mt-3 space-y-2">
                {recentSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm transition hover:border-cyan-500/40"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSession(session)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="text-zinc-200">
                        {session.input_profile?.investment_goal || 'Investment recommendation'}
                      </span>
                    </button>
                    <span className="text-zinc-500">
                      {new Date(session.created_at).toLocaleDateString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={(event) =>
                        handleDeleteSession(event, session.id)
                      }
                      disabled={deletingSessionId === session.id}
                      className="rounded-md border border-rose-500/30 px-2 py-1 text-xs text-rose-200 hover:bg-rose-500/10 disabled:opacity-60"
                    >
                      {deletingSessionId === session.id
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

            {optimization && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-6">
              <div className="mb-5 flex items-center gap-3">
                <BarChart3 className="h-5 w-5 text-emerald-300" />
                <h2 className="text-lg font-semibold text-white">
                Optimized Allocation
              </h2>
              <p className="text-sm text-zinc-500">
                Optimized from current recommendation set. Existing holdings are not included in this optimizer response.
              </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-zinc-950 p-4">
                  <p className="text-sm text-zinc-500">Expected return</p>
                  <p className="mt-1 text-2xl font-semibold text-emerald-300">
                    {percent(optimization.expected_return)}%
                  </p>
                </div>
                <div className="rounded-lg bg-zinc-950 p-4">
                  <p className="text-sm text-zinc-500">Risk</p>
                  <p className="mt-1 text-2xl font-semibold text-white">
                    {percent(optimization.portfolio_risk)}%
                  </p>
                </div>
                <div className="rounded-lg bg-zinc-950 p-4">
                  <p className="text-sm text-zinc-500">Sharpe ratio</p>
                  <p className="mt-1 text-2xl font-semibold text-cyan-300">
                    {percent(optimization.sharpe_ratio)}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {optimization.allocation?.map((item) => (
                  <div
                    key={item.fund_name}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"
                  >
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-zinc-200">
                        {item.fund_name}
                      </span>
                      <span className="font-semibold text-cyan-200">
                        {percent(item.allocation_percent)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-zinc-800">
                      <div
                        className="h-2 rounded-full bg-cyan-400"
                        style={{
                          width: `${Math.min(
                            100,
                            Number(item.allocation_percent || 0)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {optimization.allocation?.length > 0 && (
                  <p className="text-xs text-zinc-500">
                    Allocation total: {percent(optimization.totalAllocation)}%
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default InvestmentPlanner;
