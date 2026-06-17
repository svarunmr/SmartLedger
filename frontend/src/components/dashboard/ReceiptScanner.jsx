import React, { useState } from 'react';
import { Trash2, UploadCloud } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import {
  commitReceiptTransactions,
  previewTransactionsFromImage,
} from '../../services/transactionService';
import { CATEGORIES } from '../../utils/constants';

const emptyDraft = {
  description: '',
  amount: '',
  date: new Date().toISOString().slice(0, 10),
  category: 'miscellaneous',
  is_recurring: false,
};

const ReceiptScanner = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState('');

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/webp',
    ];

    if (!validTypes.includes(file.type)) {
      setError('Upload a JPEG, PNG, or WebP receipt image.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Receipt image must be smaller than 5MB.');
      event.target.value = '';
      return;
    }

    setLoading(true);
    setError('');
    setSavedCount(0);

    try {
      const response = await previewTransactionsFromImage(file);
      const extracted = response.drafts || response.transactions || [];
      setDrafts(extracted);
      if (!extracted.length) {
        setError(
          response.message ||
            response.error ||
            'No transactions were detected. Try a clearer receipt image.'
        );
      }
    } catch (err) {
      setDrafts([]);
      setError(
        err.code === 'ECONNABORTED'
          ? 'Receipt parsing timed out. Try a clearer image or try again in a moment.'
          :
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.response?.data?.error_message ||
          'Receipt extraction failed. Check your AI key and try again.'
      );
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  };

  const updateDraft = (index, field, value) => {
    setDrafts((current) =>
      current.map((draft, draftIndex) =>
        draftIndex === index
          ? {
              ...draft,
              [field]: value,
            }
          : draft
      )
    );
  };

  const removeDraft = (index) => {
    setDrafts((current) =>
      current.filter((_, draftIndex) => draftIndex !== index)
    );
  };

  const saveDrafts = async () => {
    setSaving(true);
    setError('');

    try {
      const response = await commitReceiptTransactions(drafts);
      setSavedCount(response.count || 0);
      setDrafts([]);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          'Unable to save reviewed transactions.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardCard
      title="AI Receipt Scanner"
      subtitle="Preview extracted rows, edit them, then save only what looks right."
    >
      <div className="space-y-5">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-700 bg-zinc-950/40 p-8 text-center transition hover:border-cyan-500/50">
          <UploadCloud className="h-9 w-9 text-cyan-300" />
          <span className="mt-3 font-semibold text-white">
            {loading ? 'Reading receipt...' : 'Upload receipt for preview'}
          </span>
          <span className="mt-1 text-sm text-zinc-500">
            PNG, JPG, JPEG, or WebP up to 5MB
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/jpg,image/webp"
            className="hidden"
            onChange={handleUpload}
            disabled={loading}
          />
        </label>

        {error && <ErrorState message={error} />}

        {savedCount > 0 && (
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-4 text-emerald-100">
            Saved {savedCount} reviewed transaction
            {savedCount === 1 ? '' : 's'}.
          </div>
        )}

        {drafts.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-semibold text-white">
                  Review extracted transactions
                </h3>
                <p className="text-sm text-zinc-500">
                  Edit or delete any row before saving.
                </p>
              </div>
              <Button
                onClick={saveDrafts}
                loading={saving}
                disabled={!drafts.length}
              >
                Save transactions
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-zinc-800 text-zinc-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Description</th>
                    <th className="py-2 pr-3 font-medium">Category</th>
                    <th className="py-2 pr-3 font-medium">Amount</th>
                    <th className="py-2 text-right font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {drafts.map((draft, index) => (
                    <tr
                      key={`${draft.description}-${index}`}
                      className="border-b border-zinc-800/60"
                    >
                      <td className="py-3 pr-3">
                        <input
                          type="date"
                          value={draft.date || emptyDraft.date}
                          onChange={(event) =>
                            updateDraft(index, 'date', event.target.value)
                          }
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-white"
                        />
                      </td>
                      <td className="py-3 pr-3">
                        <input
                          value={draft.description || ''}
                          onChange={(event) =>
                            updateDraft(
                              index,
                              'description',
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-white"
                        />
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={draft.category || 'miscellaneous'}
                          onChange={(event) =>
                            updateDraft(
                              index,
                              'category',
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-white"
                        >
                          {CATEGORIES.map((category) => (
                            <option
                              key={category.value}
                              value={category.value}
                            >
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pr-3">
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={draft.amount || ''}
                          onChange={(event) =>
                            updateDraft(
                              index,
                              'amount',
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-2 text-white"
                        />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeDraft(index)}
                          className="rounded-lg p-2 text-rose-200 transition hover:bg-rose-500/10"
                          aria-label="Delete extracted row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardCard>
  );
};

export default ReceiptScanner;
