import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import PageLayout from '../layouts/PageLayout';
import {
  deletePortfolioEntry,
  getPortfolio,
  purchasePortfolioFund,
  sellPortfolioEntry,
} from '../services/portfolioService';

const money = (value) =>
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

const PortfolioPage = () => {
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({
    scheme_name: 'Axis Bluechip Fund',
    units: 100,
    purchase_nav: 45,
    purchase_date: todayLocalISO(),
    record_transaction: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selling, setSelling] = useState(false);
  const [error, setError] = useState('');
  const [saleMessage, setSaleMessage] = useState('');
  const [sellTarget, setSellTarget] = useState(null);
  const [sellForm, setSellForm] = useState({
    sell_units: '',
    sell_price: '',
    sell_date: todayLocalISO(),
    create_transaction: true,
  });

  const summary = useMemo(() => {
    return entries.reduce(
      (totals, item) => ({
        invested:
          totals.invested + Number(item.invested_amount || 0),
        current:
          totals.current + Number(item.current_value || 0),
      }),
      {
        invested: 0,
        current: 0,
      }
    );
  }, [entries]);

  const loadPortfolio = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getPortfolio();
      setEntries(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Unable to load portfolio'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolio();
  }, []);

  const handleChange = (event) => {
    const { checked, name, type, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const openSellModal = (entry) => {
    const units = Number(entry.units || 0);
    const estimatedPrice = units
      ? Number(entry.current_value || 0) / units
      : '';

    setSellTarget(entry);
    setSaleMessage('');
    setSellForm({
      sell_units: units ? String(units) : '',
      sell_price: estimatedPrice ? estimatedPrice.toFixed(4) : '',
      sell_date: todayLocalISO(),
      create_transaction: true,
    });
  };

  const handleSellChange = (event) => {
    const { checked, name, type, value } = event.target;

    setSellForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const investedAmount =
        Number(form.units) * Number(form.purchase_nav);

      await purchasePortfolioFund({
        scheme_name: form.scheme_name,
        units: Number(form.units),
        invested_amount: investedAmount,
        current_value: investedAmount,
        purchase_date: form.purchase_date,
        create_transaction: Boolean(form.record_transaction),
      });

      await loadPortfolio();
    } catch (err) {
      setError(
        err.response?.data?.non_field_errors?.[0] ||
          err.response?.data?.error ||
          err.message ||
          'Unable to add portfolio entry'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSellSubmit = async (event) => {
    event.preventDefault();
    if (!sellTarget) return;

    setSelling(true);
    setError('');
    setSaleMessage('');

    try {
      const result = await sellPortfolioEntry(sellTarget.id, {
        sell_units: Number(sellForm.sell_units),
        sell_price: Number(sellForm.sell_price),
        sell_date: sellForm.sell_date,
        create_transaction: Boolean(sellForm.create_transaction),
      });

      const gain =
        result?.realized_gain_summary?.realized_gain || 0;

      setSaleMessage(
        `Sale recorded. Realized gain: INR ${money(gain)}.`
      );
      setSellTarget(null);
      await loadPortfolio();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Unable to sell portfolio units'
      );
    } finally {
      setSelling(false);
    }
  };

  const handleDelete = async (entry) => {
    setError('');
    setSaleMessage('');

    const shouldDelete = window.confirm(
      'Delete this portfolio holding?'
    );

    if (!shouldDelete) return;

    const deleteLinkedTransaction =
      Boolean(entry.purchase_transaction) &&
      window.confirm(
        'Also delete the linked purchase transaction? Unrelated transactions will not be touched.'
      );

    try {
      await deletePortfolioEntry(entry.id, {
        deleteLinkedTransaction,
      });
      setEntries((current) =>
        current.filter((item) => item.id !== entry.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Unable to delete portfolio entry'
      );
    }
  };

  return (
    <PageLayout
      title="Portfolio"
      subtitle="Track mutual fund holdings stored through the Django portfolio APIs."
    >
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-500/25 bg-rose-500/10 p-4 text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {saleMessage && (
        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-4 text-emerald-100">
          {saleMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
          <p className="text-sm text-zinc-500">Invested amount</p>
          <p className="mt-2 text-3xl font-semibold text-white">
            INR {money(summary.invested)}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
          <p className="text-sm text-zinc-500">Current value</p>
          <p className="mt-2 text-3xl font-semibold text-cyan-300">
            INR {money(summary.current)}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-5">
          <p className="text-sm text-zinc-500">Net gain</p>
          <p
            className={`mt-2 text-3xl font-semibold ${
              summary.current - summary.invested >= 0
                ? 'text-emerald-300'
                : 'text-rose-300'
            }`}
          >
            INR {money(summary.current - summary.invested)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_1fr]">
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-6"
        >
          <div className="mb-5 flex items-center gap-3">
            <Plus className="h-5 w-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">
              Add Holding
            </h2>
          </div>

          <div className="space-y-4">
            <label className="space-y-2 text-sm text-zinc-300">
              Scheme name
              <input
                name="scheme_name"
                value={form.scheme_name}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                required
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="space-y-2 text-sm text-zinc-300">
                Units
                <input
                  name="units"
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  value={form.units}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  required
                />
              </label>

              <label className="space-y-2 text-sm text-zinc-300">
                Purchase NAV
                <input
                  name="purchase_nav"
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  value={form.purchase_nav}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  required
                />
              </label>
            </div>

            <label className="space-y-2 text-sm text-zinc-300">
              Purchase date
              <input
                name="purchase_date"
                type="date"
                value={form.purchase_date}
                onChange={handleChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                required
              />
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-300">
              <input
                name="record_transaction"
                type="checkbox"
                checked={form.record_transaction}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                Record this purchase as an investment transaction so ledger cash flow and portfolio stay linked.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-3 font-semibold text-zinc-950 transition hover:bg-cyan-300 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? 'Saving...' : 'Add to Portfolio'}
          </button>
        </form>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-6">
          <div className="mb-5 flex items-center gap-3">
            <Wallet className="h-5 w-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">
              Holdings
            </h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-cyan-300" />
            </div>
          ) : entries.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-zinc-800 text-zinc-500">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Scheme</th>
                    <th className="py-3 pr-4 font-medium">Units</th>
                    <th className="py-3 pr-4 font-medium">Invested</th>
                    <th className="py-3 pr-4 font-medium">Current</th>
                    <th className="py-3 pr-4 font-medium">Unrealized gain</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const gain =
                      Number(entry.current_value || 0) -
                      Number(entry.invested_amount || 0);
                    const isFlat = Math.abs(gain) < 0.01;

                    return (
                      <tr
                        key={entry.id}
                        className="border-b border-zinc-800/70 text-zinc-200"
                      >
                        <td className="py-4 pr-4">
                          <div>
                            <p>
                              {entry.fund?.scheme_name || 'Custom fund'}
                            </p>
                            {isFlat && (
                              <p className="mt-1 max-w-xs text-xs text-zinc-500">
                                Gain is 0 because current value equals invested amount.
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-4 pr-4">
                          {money(entry.units)}
                        </td>
                        <td className="py-4 pr-4">
                          INR {money(entry.invested_amount)}
                        </td>
                        <td className="py-4 pr-4">
                          INR {money(entry.current_value)}
                        </td>
                        <td
                          className={`py-4 pr-4 ${
                            gain >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          INR {money(gain)}
                        </td>
                        <td className="py-4 pr-4">
                          {entry.purchase_date}
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openSellModal(entry)}
                              className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/20"
                            >
                              Sell
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(entry)}
                              className="inline-flex items-center rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-200 transition hover:bg-rose-500/20"
                              aria-label="Delete holding"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-zinc-700 p-10 text-center text-zinc-500">
              No portfolio entries yet.
            </div>
          )}
        </div>
      </div>

      {sellTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4">
          <form
            onSubmit={handleSellSubmit}
            className="w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-900 p-6 shadow-2xl"
          >
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-white">
                Sell Holding
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                {sellTarget.fund?.scheme_name || 'Custom fund'}
              </p>
            </div>

            <div className="space-y-4">
              <label className="space-y-2 text-sm text-zinc-300">
                Sell units
                <input
                  name="sell_units"
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  max={sellTarget.units}
                  value={sellForm.sell_units}
                  onChange={handleSellChange}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  required
                />
              </label>

              <label className="space-y-2 text-sm text-zinc-300">
                Sell price per unit
                <input
                  name="sell_price"
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  value={sellForm.sell_price}
                  onChange={handleSellChange}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  required
                />
              </label>

              <label className="space-y-2 text-sm text-zinc-300">
                Sell date
                <input
                  name="sell_date"
                  type="date"
                  value={sellForm.sell_date}
                  onChange={handleSellChange}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
                  required
                />
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-300">
                <input
                  name="create_transaction"
                  type="checkbox"
                  checked={sellForm.create_transaction}
                  onChange={handleSellChange}
                  className="mt-1"
                />
                <span>
                  Record sale proceeds in the ledger.
                </span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSellTarget(null)}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={selling}
                className="flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-300 disabled:opacity-60"
              >
                {selling && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save Sale
              </button>
            </div>
          </form>
        </div>
      )}
    </PageLayout>
  );
};

export default PortfolioPage;
