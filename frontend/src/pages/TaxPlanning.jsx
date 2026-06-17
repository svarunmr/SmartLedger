import React, { useEffect, useMemo, useState } from 'react';
import PageLayout from '../layouts/PageLayout';
import { useAuth } from '../AuthContext';
import {
  calculateCapitalGains,
  getTaxPlanningAnalysis,
} from '../services/taxPlanningService';
import { getPortfolioSales } from '../services/portfolioService';
import useFinancialSnapshot from '../hooks/useFinancialSnapshot';

const normalizeText = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean).join('\n');
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, entry]) => {
        const label = key
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (char) => char.toUpperCase());
        const text = normalizeText(entry);
        return text ? `${label}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');
  }

  return String(value);
};

const normalizeList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean);
  }

  const text = normalizeText(value);
  return text ? [text] : [];
};

const TaxPlanning = () => {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('capital-gains');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [capitalGainsResult, setCapitalGainsResult] = useState(null);
  const [taxAnalysisResult, setTaxAnalysisResult] = useState(null);
  const [sales, setSales] = useState([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const financialSnapshot = useFinancialSnapshot({
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) return;

    const loadSales = async () => {
      setSalesLoading(true);
      try {
        const data = await getPortfolioSales();
        setSales(Array.isArray(data) ? data : []);
      } catch {
        setSales([]);
      } finally {
        setSalesLoading(false);
      }
    };

    loadSales();
  }, [isAuthenticated]);

  const realizedSummary = useMemo(() => {
    return sales.reduce(
      (totals, sale) => ({
        saleValue:
          totals.saleValue + Number(sale.sale_value || 0),
        costBasis:
          totals.costBasis + Number(sale.cost_basis || 0),
        realizedGain:
          totals.realizedGain + Number(sale.realized_gain || 0),
      }),
      {
        saleValue: 0,
        costBasis: 0,
        realizedGain: 0,
      }
    );
  }, [sales]);

  const normalizedTaxAnalysis = useMemo(() => {
    if (!taxAnalysisResult) return null;

    const quickTips = normalizeList(taxAnalysisResult.quick_tips);
    const warnings = normalizeList(taxAnalysisResult.warnings);
    const goodHabits = normalizeList(taxAnalysisResult.good_habits);

    return {
      ...taxAnalysisResult,
      message: normalizeText(taxAnalysisResult.message),
      summary: normalizeText(
        taxAnalysisResult.summary ||
          taxAnalysisResult.overview ||
          taxAnalysisResult.detailed_analysis
      ),
      suggestion: normalizeText(
        taxAnalysisResult.suggestion ||
          (quickTips.length ? quickTips : '')
      ),
      detailed_analysis: normalizeText(
        taxAnalysisResult.detailed_analysis ||
          taxAnalysisResult.analysis ||
          taxAnalysisResult.overview
      ),
      quick_tips: quickTips,
      warnings,
      good_habits: goodHabits,
    };
  }, [taxAnalysisResult]);

  // ================================
  // CAPITAL GAINS STATE
  // ================================
  const [capitalGainsForm, setCapitalGainsForm] =
    useState({
      purchase_price: '',
      current_price: '',
      units: '',
      purchase_date: '',
      asset_type: 'EQUITY',
      income_tax_rate: '0.30',
    });

  // ================================
  // ANALYSIS STATE
  // ================================
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const years = Array.from({ length: 5 }, (_, i) =>
    new Date().getFullYear() - i
  );

  // ================================
  // HANDLE CAPITAL GAINS CHANGE
  // ================================
  const handleCapitalGainsChange = (e) => {
    const { name, value } = e.target;
    setCapitalGainsForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const usePortfolioEntryForTax = (entry) => {
    const units = Number(entry.units || 0);
    const purchasePrice = units
      ? Number(entry.invested_amount || 0) / units
      : 0;
    const currentPrice = units
      ? Number(entry.current_value || 0) / units
      : purchasePrice;

    setActiveTab('capital-gains');
    setCapitalGainsResult(null);
    setCapitalGainsForm((current) => ({
      ...current,
      purchase_price: purchasePrice.toFixed(4),
      current_price: currentPrice.toFixed(4),
      units: String(entry.units || ''),
      purchase_date: entry.purchase_date || '',
      asset_type: 'EQUITY',
    }));
  };

  // ================================
  // CALCULATE CAPITAL GAINS
  // ================================
  const handleCalculateCapitalGains = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) return;

    setLoading(true);
    setError(null);
    setCapitalGainsResult(null);

    try {
      const data = await calculateCapitalGains({
        purchase_price: parseFloat(
          capitalGainsForm.purchase_price
        ),
        current_price: parseFloat(
          capitalGainsForm.current_price
        ),
        units: parseFloat(capitalGainsForm.units),
        purchase_date: capitalGainsForm.purchase_date,
        asset_type: capitalGainsForm.asset_type,
        income_tax_rate: parseFloat(
          capitalGainsForm.income_tax_rate
        ),
      });

      setCapitalGainsResult(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          'Failed to calculate capital gains'
      );
    } finally {
      setLoading(false);
    }
  };

  // ================================
  // GET TAX ANALYSIS
  // ================================
  const handleGetTaxAnalysis = async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    setError(null);
    setTaxAnalysisResult(null);

    try {
      const data = await getTaxPlanningAnalysis(
        selectedMonth,
        selectedYear
      );

      setTaxAnalysisResult(data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          'Failed to fetch tax analysis'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <PageLayout
        title="Tax Planning"
        subtitle="Please login to access tax planning tools."
      >
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
          You need to be logged in to access tax planning
          features.
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="Tax Planning"
      subtitle="Optimize your investments with smart tax
        planning strategies."
    >
      {/* TABS */}
      <div className="flex gap-4 mb-8">
        <button
          onClick={() => setActiveTab('capital-gains')}
          className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
            activeTab === 'capital-gains'
              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
              : 'bg-slate-800/50 text-slate-400 border border-slate-700/50 hover:border-slate-600'
          }`}
        >
          Capital Gains Calculator
        </button>
        <button
          onClick={() => setActiveTab('analysis')}
          className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
            activeTab === 'analysis'
              ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
              : 'bg-slate-800/50 text-slate-400 border border-slate-700/50 hover:border-slate-600'
          }`}
        >
          Tax Analysis
        </button>
      </div>

      {/* ERROR STATE */}
      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-sm text-zinc-500">Portfolio invested</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            INR {financialSnapshot.portfolioSummary.invested.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-sm text-zinc-500">Portfolio value</p>
          <p className="mt-1 text-2xl font-semibold text-cyan-200">
            INR {financialSnapshot.portfolioSummary.current.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4">
          <p className="text-sm text-emerald-100/80">Unrealized gain</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-200">
            INR {financialSnapshot.portfolioSummary.gain.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-4">
          <p className="text-sm text-cyan-100/80">Realized gain</p>
          <p className="mt-1 text-2xl font-semibold text-cyan-200">
            INR {realizedSummary.realizedGain.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* CAPITAL GAINS TAB */}
      {activeTab === 'capital-gains' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* FORM */}
          <div className="space-y-6">
            {financialSnapshot.portfolio.length > 0 && (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                <h3 className="mb-3 text-lg font-semibold text-white">
                  Use Portfolio Holding
                </h3>
                <div className="space-y-2">
                  {financialSnapshot.portfolio.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => usePortfolioEntryForTax(entry)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-left transition hover:border-cyan-500/40"
                    >
                      <p className="font-medium text-white">
                        {entry.fund?.scheme_name || 'Custom fund'}
                      </p>
                      <p className="mt-1 text-sm text-zinc-500">
                        {entry.units} units / bought {entry.purchase_date}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
              <h3 className="mb-3 text-lg font-semibold text-white">
                Realized Sale History
              </h3>
              {salesLoading ? (
                <p className="text-sm text-zinc-500">Loading sales...</p>
              ) : sales.length ? (
                <div className="space-y-2">
                  {sales.slice(0, 5).map((sale) => (
                    <div
                      key={sale.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-zinc-200">
                          {sale.fund_name || 'Closed holding'}
                        </span>
                        <span
                          className={
                            Number(sale.realized_gain || 0) >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }
                        >
                          INR {Number(sale.realized_gain || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-500">
                        Sold {sale.sell_units} units on {sale.sell_date}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-500">
                  No realized sales yet. Capital gains below are only a calculator until a holding is sold.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-cyan-500/20 bg-white/5 p-6 backdrop-blur-xl">
              <h3 className="mb-4 text-lg font-semibold text-white">
                Capital Gains Information
              </h3>

              <form
                onSubmit={
                  handleCalculateCapitalGains
                }
                className="space-y-4"
              >
                {/* ASSET TYPE */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Asset Type *
                  </label>
                  <select
                    name="asset_type"
                    value={capitalGainsForm.asset_type}
                    onChange={
                      handleCapitalGainsChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="EQUITY">
                      Equity / Equity Mutual Fund
                    </option>
                    <option value="DEBT">
                      Debt Mutual Fund
                    </option>
                  </select>
                </div>

                {/* PURCHASE PRICE */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Purchase Price (INR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="purchase_price"
                    value={
                      capitalGainsForm.purchase_price
                    }
                    onChange={
                      handleCapitalGainsChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="Enter purchase price"
                    required
                  />
                </div>

                {/* CURRENT PRICE */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Current Price (INR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="current_price"
                    value={
                      capitalGainsForm.current_price
                    }
                    onChange={
                      handleCapitalGainsChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="Enter current price"
                    required
                  />
                </div>

                {/* UNITS */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Units/Quantity *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="units"
                    value={capitalGainsForm.units}
                    onChange={
                      handleCapitalGainsChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="Enter quantity"
                    required
                  />
                </div>

                {/* PURCHASE DATE */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Purchase Date *
                  </label>
                  <input
                    type="date"
                    name="purchase_date"
                    value={
                      capitalGainsForm.purchase_date
                    }
                    onChange={
                      handleCapitalGainsChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                    required
                  />
                </div>

                {/* INCOME TAX RATE */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Income Tax Rate *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="income_tax_rate"
                    value={
                      capitalGainsForm.income_tax_rate
                    }
                    onChange={
                      handleCapitalGainsChange
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="Enter tax rate"
                    required
                  />
                </div>

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-cyan-500 py-2.5 font-semibold text-white transition-colors hover:bg-cyan-600 disabled:opacity-50"
                >
                  {loading
                    ? 'Calculating...'
                    : 'Calculate Capital Gains'}
                </button>
              </form>
            </div>
          </div>

          {/* RESULTS */}
          <div>
            {capitalGainsResult ? (
              <div className="rounded-2xl border border-cyan-500/20 bg-white/5 p-6 backdrop-blur-xl space-y-4">
                <h3 className="text-lg font-semibold text-white">
                  Calculation Results
                </h3>

                {/* TOTAL INVESTMENT */}
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400 mb-1">
                    Total Investment
                  </p>
                  <p className="text-2xl font-bold text-cyan-400">
                    INR{' '}
                    {capitalGainsResult.total_investment?.toLocaleString(
                      'en-IN',
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}
                  </p>
                </div>

                {/* CURRENT VALUE */}
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400 mb-1">
                    Current Value
                  </p>
                  <p className="text-2xl font-bold text-cyan-400">
                    INR{' '}
                    {capitalGainsResult.current_value?.toLocaleString(
                      'en-IN',
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}
                  </p>
                </div>

                {/* CAPITAL GAINS */}
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400 mb-1">
                    Capital Gains
                  </p>
                  <p
                    className={`text-2xl font-bold ${
                      capitalGainsResult.capital_gains >= 0
                        ? 'text-green-400'
                        : 'text-rose-400'
                    }`}
                  >
                    INR{' '}
                    {capitalGainsResult.capital_gains?.toLocaleString(
                      'en-IN',
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}
                  </p>
                </div>

                {/* TAX LIABILITY */}
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400 mb-1">
                    Tax Liability
                  </p>
                  <p className="text-2xl font-bold text-orange-400">
                    INR{' '}
                    {capitalGainsResult.tax_liability?.toLocaleString(
                      'en-IN',
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}
                  </p>
                </div>

                {/* NET GAIN AFTER TAX */}
                <div className="rounded-lg bg-cyan-500/10 p-4 border border-cyan-500/30">
                  <p className="text-sm text-slate-400 mb-1">
                    Net Gain After Tax
                  </p>
                  <p className="text-2xl font-bold text-cyan-400">
                    INR{' '}
                    {capitalGainsResult.net_gain_after_tax?.toLocaleString(
                      'en-IN',
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }
                    )}
                  </p>
                </div>

                {/* GAIN PERCENTAGE */}
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400 mb-1">
                    Return Percentage
                  </p>
                  <p
                    className={`text-2xl font-bold ${
                      capitalGainsResult.gain_percentage >= 0
                        ? 'text-green-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {capitalGainsResult.gain_percentage?.toFixed(2)}%
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/30 p-6 text-center text-slate-500">
                <p>
                  Fill in the form and calculate to see
                  your capital gains results.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ANALYSIS TAB */}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
          {/* FILTERS */}
          <div className="rounded-2xl border border-cyan-500/20 bg-white/5 p-6 backdrop-blur-xl">
            <h3 className="mb-4 text-lg font-semibold text-white">
              Select Period for Tax Analysis
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* MONTH SELECT */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Month
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) =>
                    setSelectedMonth(
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                >
                  {months.map((month) => (
                    <option
                      key={month.value}
                      value={month.value}
                    >
                      {month.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* YEAR SELECT */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Year
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) =>
                    setSelectedYear(
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white focus:border-cyan-500 focus:outline-none"
                >
                  {years.map((year) => (
                    <option
                      key={year}
                      value={year}
                    >
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              {/* BUTTON */}
              <div className="flex items-end">
                <button
                  onClick={handleGetTaxAnalysis}
                  disabled={loading}
                  className="w-full rounded-lg bg-cyan-500 py-2.5 font-semibold text-white transition-colors hover:bg-cyan-600 disabled:opacity-50"
                >
                  {loading
                    ? 'Analyzing...'
                    : 'Get Analysis'}
                </button>
              </div>
            </div>
          </div>

          {/* RESULTS */}
          {normalizedTaxAnalysis ? (
            <div className="rounded-2xl border border-cyan-500/20 bg-white/5 p-6 backdrop-blur-xl space-y-4">
              <h3 className="text-lg font-semibold text-white">
                Tax Analysis Results
              </h3>

              {normalizedTaxAnalysis.fallback_used ? (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-100">
                  Gemini unavailable: {normalizedTaxAnalysis.message || 'AI provider unavailable'}. Showing deterministic fallback.
                </div>
              ) : normalizedTaxAnalysis.ai_available ? (
                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-3 text-sm text-cyan-100">
                  Powered by Gemini
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400">Realized gains</p>
                  <p className="mt-1 text-xl font-semibold text-cyan-300">
                    INR {realizedSummary.realizedGain.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400">Unrealized gains</p>
                  <p className="mt-1 text-xl font-semibold text-emerald-300">
                    INR {financialSnapshot.portfolioSummary.gain.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-800/50 p-4">
                  <p className="text-sm text-slate-400">Sales recorded</p>
                  <p className="mt-1 text-xl font-semibold text-white">
                    {sales.length}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {normalizedTaxAnalysis.message && (
                  <p className="text-slate-400">
                    {normalizedTaxAnalysis.message}
                  </p>
                )}

                  {/* SUMMARY */}
                  {normalizedTaxAnalysis.summary && (
                    <div className="rounded-lg bg-slate-800/50 p-4">
                      <h4 className="font-semibold text-cyan-400 mb-2">
                        Summary
                      </h4>
                      <p className="text-slate-300 whitespace-pre-wrap">
                        {normalizedTaxAnalysis.summary}
                      </p>
                    </div>
                  )}

                  {normalizedTaxAnalysis.warnings.length > 0 && (
                    <div className="rounded-lg bg-slate-800/50 p-4">
                      <h4 className="font-semibold text-amber-300 mb-2">
                        Warnings
                      </h4>
                      <ul className="list-disc space-y-2 pl-5 text-slate-300">
                        {normalizedTaxAnalysis.warnings.map((item, index) => (
                          <li key={`${item}-${index}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* SUGGESTIONS */}
                  {normalizedTaxAnalysis.suggestion && (
                    <div className="rounded-lg bg-slate-800/50 p-4">
                      <h4 className="font-semibold text-cyan-400 mb-2">
                        Recommendations
                      </h4>
                      <p className="text-slate-300 whitespace-pre-wrap">
                        {normalizedTaxAnalysis.suggestion}
                      </p>
                    </div>
                  )}

                  {normalizedTaxAnalysis.good_habits.length > 0 && (
                    <div className="rounded-lg bg-slate-800/50 p-4">
                      <h4 className="font-semibold text-emerald-300 mb-2">
                        Good Habits
                      </h4>
                      <ul className="list-disc space-y-2 pl-5 text-slate-300">
                        {normalizedTaxAnalysis.good_habits.map((item, index) => (
                          <li key={`${item}-${index}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* DETAILED ANALYSIS */}
                  {normalizedTaxAnalysis.detailed_analysis && (
                    <div className="rounded-lg bg-slate-800/50 p-4">
                      <h4 className="font-semibold text-cyan-400 mb-2">
                        Detailed Analysis
                      </h4>
                      <p className="text-slate-300 whitespace-pre-wrap">
                        {normalizedTaxAnalysis.detailed_analysis}
                      </p>
                    </div>
                  )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/30 p-6 text-center text-slate-500">
              Select a period and run analysis to see tax actions from real ledger and portfolio data.
            </div>
          )}
        </div>
      )}
    </PageLayout>
  );
};

export default TaxPlanning;
