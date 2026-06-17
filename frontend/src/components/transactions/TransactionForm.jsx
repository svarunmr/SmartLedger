import React from 'react';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import Input from '../ui/Input';
import { CATEGORIES } from '../../utils/constants';

const TransactionForm = ({
  error,
  formData,
  handleAddTransaction,
  handleChange,
}) => {
  return (
    <form
      className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/70 p-5"
      onSubmit={handleAddTransaction}
    >
      {error && <ErrorState message={error} />}

      <Input
        label="Date"
        type="date"
        name="date"
        value={formData.date}
        onChange={handleChange}
        required
      />

      <label className="space-y-2 text-sm text-zinc-300">
        Category
        <select
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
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
        type="text"
        name="description"
        value={formData.description}
        onChange={handleChange}
        required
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
      />

      <label className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-300">
        <input
          type="checkbox"
          name="is_recurring"
          checked={formData.is_recurring}
          onChange={handleChange}
        />
        Recurring transaction
      </label>

      <Button type="submit" className="w-full">
        Add Transaction
      </Button>
    </form>
  );
};

export default TransactionForm;
