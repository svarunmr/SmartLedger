import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { createTransaction } from '../services/transactionService';
import MultiTransactionForm from '../components/transactions/MultiTransactionForm';
import PageLayout from '../layouts/PageLayout';

const AddTransactionsPage = () => {
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return (
      <PageLayout
        title="Add Transactions"
        subtitle="Please login to add transactions."
      >
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
          You need to be logged in to add transactions.
        </div>
      </PageLayout>
    );
  }

  const handleSave = async (transactions) => {
    setLoading(true);
    setError(null);

    try {
      // Save all transactions one by one
      const promises = transactions.map((transaction) =>
        createTransaction(transaction)
      );

      await Promise.all(promises);

      // Redirect to transactions page after successful save
      setTimeout(() => {
        window.location.href = '/transactions';
      }, 1000);
    } catch (err) {
      console.error('Error saving transactions:', err);
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          err.message ||
          'Failed to save transactions'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    window.location.href = '/transactions';
  };

  return (
    <PageLayout
      title="Add Transactions"
      subtitle="Add one or multiple transactions quickly."
    >
      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-rose-300">
          {error}
        </div>
      )}

      <MultiTransactionForm
        onSave={handleSave}
        onCancel={handleCancel}
        loading={loading}
      />
    </PageLayout>
  );
};

export default AddTransactionsPage;
