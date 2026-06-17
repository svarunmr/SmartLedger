import React, { useEffect, useState } from 'react';
import PageLayout from '../layouts/PageLayout';
import { useAuth } from '../AuthContext';
import {
  getSIPPlans,
  getSipRecommendations,
  createSipPlan,
  updateSIPPlan,
  deleteSIPPlan,
} from '../services/recommendationService';
import useFinancialSnapshot from '../hooks/useFinancialSnapshot';
import { useToast } from '../components/common/ToastProvider';
import { getApiErrorMessage } from '../utils/apiError';

const formatValue = (value) => {
  if (value === null || value === undefined) return '';

  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => formatValue(item))
      .filter(Boolean)
      .join('\n');
  }

  if (typeof value === 'object') {
    const label =
      value.fund_name ||
      value.scheme_name ||
      value.title ||
      value.category ||
      'Recommendation';
    const amount =
      value.allocation_amount_inr !== undefined
        ? `INR ${Number(value.allocation_amount_inr || 0).toLocaleString('en-IN')}`
        : '';
    const rationale =
      value.rationale ||
      value.reason ||
      value.explanation ||
      value.description ||
      '';

    return [label, amount, rationale].filter(Boolean).join(' - ');
  }

  return String(value);
};

const renderStructuredValue = (value) => {
  if (Array.isArray(value)) {
    return (
      <div className="space-y-3">
        {value.map((item, index) => (
          <div
            key={`${formatValue(item)}-${index}`}
            className="rounded-lg border border-slate-700 bg-slate-900/70 p-3"
          >
            <p className="text-slate-300 leading-relaxed whitespace-pre-line">
              {formatValue(item)}
            </p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <p className="text-slate-300 leading-relaxed whitespace-pre-line">
      {formatValue(value)}
    </p>
  );
};

const SIPPlanner = () => {
  const { isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    age: 28,
    profession: 'Software Engineer',
    monthly_income: '',
    monthly_expenses: '',
    risk_tolerance: 'Moderate',
    investment_horizon: 10,
    investment_goal: 'Wealth Creation',
  });
  const [recommendation, setRecommendation] =
    useState(null);
  const [loading, setLoading] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [sipPlans, setSipPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [planActionId, setPlanActionId] = useState('');
  const [editingPlan, setEditingPlan] = useState(null);
  const [manualLedgerFields, setManualLedgerFields] = useState({});
  const [editForm, setEditForm] = useState({
    monthly_amount: '',
    goal: '',
    risk_level: 'Moderate',
    investment_horizon: 10,
    start_date: '',
    status: 'active',
  });
  const [error, setError] = useState(null);
  const [planMessage, setPlanMessage] = useState('');
  const financialSnapshot = useFinancialSnapshot({
    enabled: isAuthenticated,
  });
  const { notify } = useToast();

  useEffect(() => {
    if (!financialSnapshot.loading) {
      setFormData((current) => ({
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
    }
  }, [
    financialSnapshot.loading,
    financialSnapshot.monthlyIncome,
    financialSnapshot.monthlyExpenses,
    manualLedgerFields.monthly_income,
    manualLedgerFields.monthly_expenses,
  ]);

  const loadSipPlans = async () => {
    if (!isAuthenticated) return;

    setPlansLoading(true);

    try {
      const data = await getSIPPlans();
      setSipPlans(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load SIP plans'));
    } finally {
      setPlansLoading(false);
    }
  };

  useEffect(() => {
    loadSipPlans();
  }, [isAuthenticated]);

  const handleChange = (e) => {
    if (
      e.target.name === 'monthly_income' ||
      e.target.name === 'monthly_expenses'
    ) {
      setManualLedgerFields((current) => ({
        ...current,
        [e.target.name]: true,
      }));
    }

    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const getRecommendation = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setError(
        'Please login to get SIP recommendations'
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getSipRecommendations({
        age: parseInt(formData.age),
        profession: formData.profession,
        monthly_income: parseFloat(
          formData.monthly_income
        ),
        monthly_expenses: parseFloat(
          formData.monthly_expenses
        ),
        risk_tolerance: formData.risk_tolerance,
        investment_horizon: parseInt(
          formData.investment_horizon
        ),
        investment_goal: formData.investment_goal,
      });

      setRecommendation(data);
      if (data?.fallback_used) {
        setPlanMessage(
          `Gemini unavailable: ${
            data.message || 'AI provider unavailable'
          }. Showing deterministic SIP guidance.`
        );
      } else {
        setPlanMessage(data?.ai_available ? 'Powered by Gemini' : '');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch recommendation'));
    } finally {
      setLoading(false);
    }
  };

  const savePlan = async () => {
    if (!recommendation) return;

    setSavingPlan(true);
    setError(null);
    setPlanMessage('');

    try {
      await createSipPlan({
        monthly_amount: Number(recommendation.amount || 0),
        goal: formData.investment_goal,
        risk_level: formData.risk_tolerance,
        investment_horizon: Number(formData.investment_horizon),
        status: 'active',
      });

      setPlanMessage('Saved as an active SIP plan.');
      notify('SIP plan saved.', 'success');
      await loadSipPlans();
      await financialSnapshot.refresh();
    } catch (err) {
      const message = getApiErrorMessage(err, 'Unable to save SIP plan');
      setError(message);
      notify(message, 'error');
    } finally {
      setSavingPlan(false);
    }
  };

  const beginEditPlan = (plan) => {
    setEditingPlan(plan);
    setEditForm({
      monthly_amount: plan.monthly_amount || '',
      goal: plan.goal || '',
      risk_level: plan.risk_level || 'Moderate',
      investment_horizon: plan.investment_horizon || 10,
      start_date: plan.start_date || '',
      status: plan.status || 'active',
    });
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const refreshPlansAndSnapshot = async () => {
    await loadSipPlans();
    await financialSnapshot.refresh();
  };

  const updatePlan = async (plan, patch, successMessage) => {
    setPlanActionId(`${plan.id}-${Object.keys(patch)[0]}`);
    setError(null);
    setPlanMessage('');

    try {
      const updated = await updateSIPPlan(plan.id, patch);
      setSipPlans((current) =>
        current.map((item) =>
          item.id === plan.id ? updated : item
        )
      );
      setPlanMessage(successMessage);
      notify(successMessage, 'success');
      await financialSnapshot.refresh();
    } catch (err) {
      const message = getApiErrorMessage(err, 'Unable to update SIP plan');
      setError(message);
      notify(message, 'error');
    } finally {
      setPlanActionId('');
    }
  };

  const saveEditedPlan = async (event) => {
    event.preventDefault();
    if (!editingPlan) return;

    setPlanActionId(`${editingPlan.id}-edit`);
    setError(null);
    setPlanMessage('');

    try {
      const payload = {
        monthly_amount: Number(editForm.monthly_amount),
        goal: editForm.goal,
        risk_level: editForm.risk_level,
        investment_horizon: Number(editForm.investment_horizon),
        status: editForm.status,
      };
      if (editForm.start_date) {
        payload.start_date = editForm.start_date;
      }
      const updated = await updateSIPPlan(editingPlan.id, payload);
      setSipPlans((current) =>
        current.map((item) =>
          item.id === editingPlan.id ? updated : item
        )
      );
      setEditingPlan(null);
      setPlanMessage('SIP plan updated.');
      notify('SIP plan updated.', 'success');
      await refreshPlansAndSnapshot();
    } catch (err) {
      const message = getApiErrorMessage(err, 'Unable to update SIP plan');
      setError(message);
      notify(message, 'error');
    } finally {
      setPlanActionId('');
    }
  };

  const removePlan = async (plan) => {
    if (!window.confirm('Delete this SIP plan?')) return;

    const previousPlans = sipPlans;
    setPlanActionId(`${plan.id}-delete`);
    setSipPlans((current) =>
      current.filter((item) => item.id !== plan.id)
    );
    setError(null);
    setPlanMessage('');

    try {
      await deleteSIPPlan(plan.id);
      setPlanMessage('SIP plan deleted.');
      notify('SIP plan deleted.', 'success');
      await financialSnapshot.refresh();
    } catch (err) {
      setSipPlans(previousPlans);
      const message = getApiErrorMessage(err, 'Unable to delete SIP plan');
      setError(message);
      notify(message, 'error');
    } finally {
      setPlanActionId('');
    }
  };

  if (!isAuthenticated) {
    return (
      <PageLayout
        title="AI SIP Planner"
        subtitle="Get personalized mutual fund SIP recommendations."
      >
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
          Please login to access SIP planner.
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="AI SIP Planner"
      subtitle="Use this month's ledger cash flow to recommend an affordable SIP."
    >
      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-rose-300">
          {error}
        </div>
      )}
      {planMessage && (
        <div className="mb-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-200">
          {planMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-sm text-zinc-500">Ledger income</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            INR {financialSnapshot.monthlyIncome.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-sm text-zinc-500">Consumption spending</p>
          <p className="mt-1 text-2xl font-semibold text-rose-200">
            INR {financialSnapshot.monthlyExpenses.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-4">
          <p className="text-sm text-cyan-100/80">Suggested SIP capacity</p>
          <p className="mt-1 text-2xl font-semibold text-cyan-200">
            INR {financialSnapshot.suggestedSip.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-white">SIP Plans</h3>
            <p className="mt-1 text-sm text-zinc-500">
              Active plans reduce investable surplus. Paused and completed plans are kept for reference.
            </p>
          </div>
          {plansLoading && (
            <span className="text-sm text-cyan-200">Loading...</span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {sipPlans
            .map((plan) => (
              <div
                key={plan.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">{plan.goal}</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      {plan.risk_level || 'Moderate'} risk / {plan.investment_horizon} yrs
                    </p>
                    <span
                      className={`mt-3 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        plan.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-200'
                          : plan.status === 'paused'
                            ? 'bg-amber-500/10 text-amber-200'
                            : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {plan.status}
                    </span>
                  </div>
                  <p className="font-semibold text-cyan-200">
                    INR {Number(plan.monthly_amount || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => beginEditPlan(plan)}
                    className="rounded-md border border-cyan-500/30 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/10"
                  >
                    Edit
                  </button>
                  {plan.status === 'active' ? (
                    <button
                      type="button"
                      disabled={planActionId === `${plan.id}-status`}
                      onClick={() =>
                        updatePlan(plan, { status: 'paused' }, 'SIP plan paused.')
                      }
                      className="rounded-md border border-amber-500/30 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/10 disabled:opacity-60"
                    >
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={planActionId === `${plan.id}-status`}
                      onClick={() =>
                        updatePlan(plan, { status: 'active' }, 'SIP plan resumed.')
                      }
                      className="rounded-md border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/10 disabled:opacity-60"
                    >
                      Resume
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={planActionId === `${plan.id}-delete`}
                    onClick={() => removePlan(plan)}
                    className="rounded-md border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/10 disabled:opacity-60"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
        </div>

        {!plansLoading &&
          sipPlans.length === 0 && (
            <p className="mt-4 rounded-lg border border-dashed border-zinc-700 p-4 text-sm text-zinc-500">
              No SIP plans yet. Generate a recommendation and save it as a plan.
            </p>
          )}
      </div>

      {editingPlan && (
        <div className="rounded-lg border border-cyan-500/20 bg-zinc-900/90 p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h3 className="font-semibold text-white">Edit SIP Plan</h3>
            <button
              type="button"
              onClick={() => setEditingPlan(null)}
              className="text-sm text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <form
            onSubmit={saveEditedPlan}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            <label className="space-y-2 text-sm text-zinc-300">
              Monthly amount
              <input
                name="monthly_amount"
                type="number"
                min="1"
                step="0.01"
                value={editForm.monthly_amount}
                onChange={handleEditChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                required
              />
            </label>
            <label className="space-y-2 text-sm text-zinc-300">
              Goal
              <input
                name="goal"
                value={editForm.goal}
                onChange={handleEditChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                required
              />
            </label>
            <label className="space-y-2 text-sm text-zinc-300">
              Risk
              <select
                name="risk_level"
                value={editForm.risk_level}
                onChange={handleEditChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              >
                <option>Low</option>
                <option>Moderate</option>
                <option>High</option>
              </select>
            </label>
            <label className="space-y-2 text-sm text-zinc-300">
              Horizon
              <input
                name="investment_horizon"
                type="number"
                min="1"
                value={editForm.investment_horizon}
                onChange={handleEditChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                required
              />
            </label>
            <label className="space-y-2 text-sm text-zinc-300">
              Start date
              <input
                name="start_date"
                type="date"
                value={editForm.start_date}
                onChange={handleEditChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              />
            </label>
            <label className="space-y-2 text-sm text-zinc-300">
              Status
              <select
                name="status"
                value={editForm.status}
                onChange={handleEditChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
              >
                <option value="active">active</option>
                <option value="paused">paused</option>
                <option value="completed">completed</option>
              </select>
            </label>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={planActionId === `${editingPlan.id}-edit`}
                className="rounded-lg bg-cyan-500 px-4 py-2 font-semibold text-white hover:bg-cyan-600 disabled:opacity-60"
              >
                {planActionId === `${editingPlan.id}-edit`
                  ? 'Saving...'
                  : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white/5 border border-cyan-500/20 backdrop-blur-xl p-6 rounded-3xl">
          <form
            onSubmit={getRecommendation}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-white mb-4">
              Your Profile
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">
                  Age
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">
                  Profession
                </label>
                <input
                  type="text"
                  name="profession"
                  value={formData.profession}
                  onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">
                  Monthly Income (INR)
                </label>
                <input
                  type="number"
                  name="monthly_income"
                  value={formData.monthly_income}
                  onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">
                  Monthly Expenses (INR)
                </label>
                <input
                  type="number"
                  name="monthly_expenses"
                  value={formData.monthly_expenses}
                  onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">
                  Risk Tolerance
                </label>
                <select
                  name="risk_tolerance"
                  value={formData.risk_tolerance}
                  onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option>Low</option>
                  <option>Moderate</option>
                  <option>High</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">
                  Investment Horizon (Years)
                </label>
                <input
                  type="number"
                  name="investment_horizon"
                  value={formData.investment_horizon}
                  onChange={handleChange}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-1">
                Investment Goal
              </label>
              <input
                type="text"
                name="investment_goal"
                value={formData.investment_goal}
                onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold py-3 px-4 rounded-xl transition-colors disabled:opacity-50"
            >
              {loading
                ? 'Analyzing Profile...'
                : 'Get AI Recommendation'}
            </button>
          </form>
        </div>

        <div>
          {recommendation ? (
            <div className="bg-slate-800 border border-slate-700 p-6 rounded-3xl h-full flex flex-col">
              <h3 className="text-xl font-bold text-white mb-4">
                Recommended SIP
              </h3>

              <div className="mb-6">
                <p className="text-sm text-slate-400 mb-1">
                  Monthly SIP Amount
                </p>
                <p className="text-4xl font-black text-cyan-400">
                  INR{' '}
                  {recommendation.amount?.toLocaleString(
                    'en-IN',
                    {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }
                  )}
                </p>
              </div>

              <div className="space-y-4 flex-1 overflow-y-auto pr-2">
                {recommendation.reasoning && (
                  <div>
                    <h4 className="text-sm uppercase tracking-wider text-slate-400 font-semibold mb-2">
                      AI Reasoning
                    </h4>
                    {renderStructuredValue(recommendation.reasoning)}
                  </div>
                )}

                {recommendation.fund_suggestions && (
                  <div>
                    <h4 className="text-sm uppercase tracking-wider text-slate-400 font-semibold mb-2">
                      Recommended Funds
                    </h4>
                    {renderStructuredValue(recommendation.fund_suggestions)}
                  </div>
                )}

                {recommendation.risk_assessment && (
                  <div>
                    <h4 className="text-sm uppercase tracking-wider text-slate-400 font-semibold mb-2">
                      Risk Assessment
                    </h4>
                    {renderStructuredValue(recommendation.risk_assessment)}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={savePlan}
                disabled={savingPlan || !recommendation.amount}
                className="mt-5 w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 font-semibold text-emerald-100 transition hover:bg-emerald-500/20 disabled:opacity-50"
              >
                {savingPlan ? 'Saving plan...' : 'Save as SIP Plan'}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center border-2 border-dashed border-slate-700 rounded-3xl p-6 text-center text-slate-500 min-h-80">
              Submit your profile to receive an
              AI-generated SIP amount and detailed
              recommendations.
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default SIPPlanner;
