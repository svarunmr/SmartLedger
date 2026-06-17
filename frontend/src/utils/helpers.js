// Navigation utilities
export const navigateTo = (hash) => {
  window.location.href = hash;
};

export const getCurrentView = () => {
  return window.location.pathname || '/';
};

// Form utilities
export const handleFormChange = (e, setFormData) => {
  const { name, value, type, checked } = e.target;
  setFormData(prev => ({
    ...prev,
    [name]: type === 'checkbox' ? checked : value
  }));
};

// Error formatting utilities
export const formatError = (error) => {
  if (typeof error === 'object') {
    return Object.values(error).flat().join(', ');
  }
  return error;
};

// Date utilities
export const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString();
};

// Amount utilities (INR formatting)
export const formatAmount = (amount) => {
  if (!amount) return 'INR 0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0
  }).format(parseFloat(amount));
};

// Validation utilities
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validateRequired = (value) => {
  return value && value.toString().trim().length > 0;
};

export const SPENDING_CATEGORIES = new Set([
  'food',
  'transport',
  'utilities',
  'entertainment',
  'health',
  'education',
  'clothing',
  'housing',
  'miscellaneous',
]);

export const getTransactionVisualMeta = (transaction = {}) => {
  const category = String(transaction.category || '').toLowerCase();

  if (category === 'income') {
    return {
      sign: '+',
      label: 'Income',
      amountColor: 'text-emerald-400',
      tone: 'positive',
      category,
    };
  }

  if (category === 'investment_return') {
    return {
      sign: '+',
      label: 'Investment return',
      amountColor: 'text-emerald-300',
      tone: 'positive',
      category,
    };
  }

  if (category === 'investment') {
    return {
      sign: '-',
      label: 'Investment',
      amountColor: 'text-cyan-300',
      tone: 'wealth',
      category,
    };
  }

  if (category === 'savings') {
    return {
      sign: '-',
      label: 'Savings',
      amountColor: 'text-blue-300',
      tone: 'wealth',
      category,
    };
  }

  if (category === 'tax') {
    return {
      sign: '-',
      label: 'Tax',
      amountColor: 'text-amber-300',
      tone: 'tax',
      category,
    };
  }

  if (category === 'transfer') {
    return {
      sign: '',
      label: 'Transfer',
      amountColor: 'text-zinc-300',
      tone: 'neutral',
      category,
    };
  }

  if (SPENDING_CATEGORIES.has(category)) {
    return {
      sign: '-',
      label: 'Spending',
      amountColor: 'text-rose-400',
      tone: 'negative',
      category,
    };
  }

  return {
    sign: '',
    label: 'Transaction',
    amountColor: 'text-zinc-300',
    tone: 'neutral',
    category,
  };
};
