import React, { useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import ReceiptUploader from './ReceiptUploader';
import { CATEGORIES } from '../../utils/constants';
import { commitReceiptTransactions } from '../../services/transactionService';

const emptyTransaction = () => ({
  date: new Date().toISOString().slice(0, 10),
  category: '',
  description: '',
  amount: '',
  is_recurring: false,
});

const categoryMap = {
  dining: 'food',
  restaurant: 'food',
  grocery: 'food',
  groceries: 'food',
  transportation: 'transport',
  gas: 'transport',
  fuel: 'transport',
  healthcare: 'health',
  medical: 'health',
  pharmacy: 'health',
  shopping: 'miscellaneous',
  cash: 'miscellaneous',
  atm: 'miscellaneous',
};

const normalizeCategory = (category) => {
  const key = String(category || '').toLowerCase();
  const allowed = CATEGORIES.some((item) => item.value === key);

  return allowed ? key : categoryMap[key] || 'miscellaneous';
};

const MultiTransactionForm = ({ onSave, onCancel }) => {
  const [transactions, setTransactions] = useState([
    emptyTransaction(),
  ]);
  const [loading, setLoading] = useState(false);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptDraftMode, setReceiptDraftMode] = useState(false);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');

  const updateTransaction = (index, field, value) => {
    setTransactions((current) =>
      current.map((transaction, txIndex) =>
        txIndex === index
          ? {
              ...transaction,
              [field]: value,
            }
          : transaction
      )
    );
  };

  const validate = () => {
    const nextErrors = transactions.map((transaction) => ({
      date: transaction.date ? '' : 'Date required',
      category: transaction.category ? '' : 'Category required',
      description: transaction.description.trim()
        ? ''
        : 'Description required',
      amount:
        Number(transaction.amount) > 0
          ? ''
          : 'Amount must be greater than zero',
    }));

    setErrors(nextErrors);

    return !nextErrors.some((error) =>
      Object.values(error).some(Boolean)
    );
  };

  const handleSave = async () => {
    setMessage('');

    if (!validate()) {
      setMessage('Fix the highlighted fields before saving.');
      return;
    }

    setLoading(true);

    try {
      const unsaved = transactions.filter((item) => !item.id);

      if (unsaved.length) {
        if (receiptDraftMode) {
          await commitReceiptTransactions(unsaved);
        } else {
          await onSave(unsaved);
        }
      }

      setMessage(
        unsaved.length
          ? `Saved ${unsaved.length} transaction(s).`
          : 'Receipt transactions were already saved.'
      );
      setTransactions([emptyTransaction()]);
      setReceiptDraftMode(false);
      setErrors([]);
    } catch (err) {
      setMessage(
        err.response?.data?.error ||
          'Failed to save transactions. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTransactionsParsed = (parsedTransactions) => {
    const formatted = parsedTransactions.map((transaction) => ({
      id: transaction.id || null,
      date:
        transaction.date || new Date().toISOString().slice(0, 10),
      category: normalizeCategory(transaction.category),
      description: transaction.description || 'Receipt transaction',
      amount: transaction.amount || '',
      is_recurring: Boolean(transaction.is_recurring),
    }));

    setTransactions(formatted.length ? formatted : [emptyTransaction()]);
    setReceiptDraftMode(Boolean(formatted.length));
    setErrors([]);
    setMessage(
      `Receipt parsed ${formatted.length} draft transaction(s). Review and save when ready.`
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <ReceiptUploader
        onTransactionsParsed={handleTransactionsParsed}
        loading={receiptLoading}
        setLoading={setReceiptLoading}
      />

      {message && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-200">
          {message}
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70">
        <div className="border-b border-zinc-800 p-5">
          <h2 className="text-xl font-semibold text-white">
            Transaction entries
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Add income, expenses, investments, taxes, or savings into one ledger.
          </p>
        </div>

        <div className="space-y-4 p-5">
          {transactions.map((transaction, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 lg:grid-cols-[150px_180px_1fr_150px_120px_44px]"
            >
              <label className="space-y-1 text-xs text-zinc-400">
                Date
                <input
                  type="date"
                  value={transaction.date}
                  onChange={(event) =>
                    updateTransaction(index, 'date', event.target.value)
                  }
                  disabled={receiptLoading}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                />
                {errors[index]?.date && (
                  <span className="text-rose-300">{errors[index].date}</span>
                )}
              </label>

              <label className="space-y-1 text-xs text-zinc-400">
                Category
                <select
                  value={transaction.category}
                  onChange={(event) =>
                    updateTransaction(
                      index,
                      'category',
                      event.target.value
                    )
                  }
                  disabled={receiptLoading}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                >
                  <option value="">Select</option>
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
                {errors[index]?.category && (
                  <span className="text-rose-300">
                    {errors[index].category}
                  </span>
                )}
              </label>

              <label className="space-y-1 text-xs text-zinc-400">
                Description
                <input
                  type="text"
                  value={transaction.description}
                  onChange={(event) =>
                    updateTransaction(
                      index,
                      'description',
                      event.target.value
                    )
                  }
                  disabled={receiptLoading}
                  placeholder="Salary, groceries, SIP, rent..."
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                />
                {errors[index]?.description && (
                  <span className="text-rose-300">
                    {errors[index].description}
                  </span>
                )}
              </label>

              <label className="space-y-1 text-xs text-zinc-400">
                Amount
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={transaction.amount}
                  onChange={(event) =>
                    updateTransaction(index, 'amount', event.target.value)
                  }
                  disabled={receiptLoading}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                />
                {errors[index]?.amount && (
                  <span className="text-rose-300">{errors[index].amount}</span>
                )}
              </label>

              <label className="flex items-center gap-2 pt-6 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={transaction.is_recurring}
                  onChange={(event) =>
                    updateTransaction(
                      index,
                      'is_recurring',
                      event.target.checked
                    )
                  }
                  disabled={receiptLoading}
                />
                Recurring
              </label>

              <button
                type="button"
                onClick={() =>
                  setTransactions((current) =>
                    current.filter((_, txIndex) => txIndex !== index)
                  )
                }
                disabled={transactions.length === 1 || receiptLoading}
                className="mt-5 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-30"
                aria-label="Remove transaction"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-zinc-800 p-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() =>
              {
                setReceiptDraftMode(false);
                setTransactions((current) => [
                  ...current,
                  emptyTransaction(),
                ]);
              }
            }
            disabled={loading || receiptLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add Row
          </button>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading || receiptLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-60"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading || receiptLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-zinc-950 transition hover:bg-cyan-300 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Saving...' : `Save ${transactions.length}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiTransactionForm;
