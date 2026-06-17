import React, { useEffect, useState } from 'react';
import { CATEGORIES } from '../../utils/constants';
import { transactionsAPI } from '../../api';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import { getTransactionVisualMeta } from '../../utils/helpers';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const DetailRow = ({ label, value, valueClassName = '' }) => (
  <div className="flex items-start justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
    <span className="text-sm text-zinc-500">{label}</span>
    <span className={`text-right text-sm font-medium text-zinc-100 ${valueClassName}`}>
      {value}
    </span>
  </div>
);

const TransactionDetailModal = ({
  isOpen,
  onClose,
  transaction,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    date: '',
    category: '',
    description: '',
    amount: '',
    is_recurring: false,
  });

  useEffect(() => {
    if (transaction) {
      setFormData({
        date: transaction.date || '',
        category: transaction.category || '',
        description: transaction.description || '',
        amount: transaction.amount || '',
        is_recurring: Boolean(transaction.is_recurring),
      });
      setIsEditing(false);
      setError('');
      setSuccess('');
    }
  }, [transaction]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditing(false);
      setError('');
      setSuccess('');
      setLoading(false);
    }
  }, [isOpen]);

  const handleChange = (event) => {
    const { checked, name, type, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = async () => {
    if (!transaction?.id) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await transactionsAPI.updateTransaction(transaction.id, formData);
      setSuccess('Transaction updated successfully.');
      setIsEditing(false);
      onUpdate?.();

      setTimeout(() => {
        setSuccess('');
        onClose();
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          'Failed to update transaction'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!transaction?.id) return;

    if (!window.confirm('Are you sure you want to delete this transaction?')) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      await transactionsAPI.deleteTransaction(transaction.id);
      onDelete?.();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          'Failed to delete transaction'
      );
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (transaction) {
      setFormData({
        date: transaction.date || '',
        category: transaction.category || '',
        description: transaction.description || '',
        amount: transaction.amount || '',
        is_recurring: Boolean(transaction.is_recurring),
      });
    }
    setIsEditing(false);
    setError('');
    setSuccess('');
  };

  if (!transaction) return null;
  const visual = getTransactionVisualMeta(transaction);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Transaction' : 'Transaction Details'}
    >
      <div className="space-y-4">
        {error && <ErrorState message={error} />}
        {success && (
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-100">
            {success}
          </div>
        )}

        {isEditing ? (
          <div className="space-y-4">
            <Input
              label="Date"
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
              disabled={loading}
            />

            <label className="space-y-2 text-sm text-zinc-300">
              <span>Category</span>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
                disabled={loading}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none transition focus:border-cyan-400 disabled:opacity-60"
              >
                <option value="">Select category</option>
                {CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </label>

            <Input
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              disabled={loading}
            />

            <Input
              label="Amount (INR)"
              type="number"
              name="amount"
              min="0.01"
              step="0.01"
              value={formData.amount}
              onChange={handleChange}
              required
              disabled={loading}
            />

            <label className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-300">
              <input
                type="checkbox"
                name="is_recurring"
                checked={formData.is_recurring}
                onChange={handleChange}
                disabled={loading}
              />
              Recurring transaction
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            <DetailRow label="Date" value={transaction.date} />
            <DetailRow
              label="Category"
              value={transaction.category}
              valueClassName="capitalize"
            />
            <DetailRow
              label="Amount"
              value={`${visual.sign}${formatCurrency(transaction.amount)}`}
              valueClassName={visual.amountColor}
            />
            <DetailRow
              label="Recurring"
              value={transaction.is_recurring ? 'Yes' : 'No'}
            />
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
              <p className="text-sm text-zinc-500">Description</p>
              <p className="mt-2 break-words text-sm text-zinc-100">
                {transaction.description}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          {isEditing ? (
            <>
              <Button
                variant="secondary"
                onClick={handleCancel}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                loading={loading}
                disabled={loading}
              >
                Save Changes
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="danger"
                onClick={handleDelete}
                loading={loading}
                disabled={loading}
              >
                Delete
              </Button>
              <Button onClick={() => setIsEditing(true)} disabled={loading}>
                Edit
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default TransactionDetailModal;
