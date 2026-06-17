// Common constants used across the application

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  TRANSACTIONS: '/transactions',
  ADD_TRANSACTIONS: '/add-transactions',
  ANALYSIS: '/analysis',
  INVESTMENTS: '/investments',
  PORTFOLIO: '/portfolio',
  TAX_PLANNING: '/tax-planning',
  SIP_PLANNER: '/sip-planner'
};

export const CATEGORIES = [
  { value: 'income', label: 'Income' },
  { value: 'food', label: 'Food' },
  { value: 'transport', label: 'Transport' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'health', label: 'Health' },
  { value: 'education', label: 'Education' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'housing', label: 'Housing' },
  { value: 'savings', label: 'Savings' },
  { value: 'investment', label: 'Investment' },
  { value: 'investment_return', label: 'Investment Return' },
  { value: 'miscellaneous', label: 'Miscellaneous' },
  { value: 'tax', label: 'Tax' },
  { value: 'transfer', label: 'Transfer' }
];

export const SORT_OPTIONS = [
  { value: 'date', label: 'Date' },
  { value: 'amount', label: 'Amount' },
  { value: 'category', label: 'Category' },
  { value: 'description', label: 'Description' }
];

export const PAGE_SIZES = [5, 10, 20, 50];

export const API_ENDPOINTS = {
  LOGIN: '/auth/jwt/create/',
  REGISTER: '/auth/users/',
  REFRESH: '/auth/jwt/refresh/',
  TRANSACTIONS: '/api/transactions/',
  TRANSACTION_IMAGE: '/api/image-to-transaction/',
  TRANSACTION_IMAGE_PREVIEW: '/api/image-to-transaction/preview/',
  TRANSACTION_IMAGE_COMMIT: '/api/image-to-transaction/commit/',
  TRANSACTION_PDF: '/api/transactions/pdf/download/',
  ANALYSIS: '/api/analysis/',
  FINANCIAL_SNAPSHOT: '/api/financial-snapshot/',
  RECOMMENDATIONS: '/api/recommendations/',
  RECOMMENDATION_SESSIONS: '/api/recommendation-sessions/',
  BASIC_FUND_RECOMMENDATIONS: '/api/mutual-funds/recommend/',
  PORTFOLIO_OPTIMIZATION: '/api/portfolio/optimize/',
  SIP_RECOMMENDATION: '/api/sip/recommend/',
  SIP_PLANS: '/api/sip-plans/',
  CAPITAL_GAINS: '/api/capital-gains/',
  PORTFOLIO: '/api/portfolio/',
  PORTFOLIO_PURCHASE: '/api/portfolio/purchase/',
  PORTFOLIO_SALES: '/api/portfolio/sales/',
  USER_UPDATE: '/api/user/update/'
};

export const MESSAGES = {
  LOGIN_SUCCESS: 'Login successful!',
  SIGNUP_SUCCESS: 'Account created successfully! Redirecting to login...',
  TRANSACTION_ADDED: 'Transaction added successfully!',
  TRANSACTION_UPDATED: 'Transaction updated successfully!',
  TRANSACTION_DELETED: 'Transaction deleted successfully!',
  ERROR_GENERIC: 'An unexpected error occurred. Please try again.',
  ERROR_NETWORK: 'Network error. Please check your connection.',
  ERROR_UNAUTHORIZED: 'Please login to continue.',
  LOADING_TRANSACTIONS: 'Loading transactions...',
  NO_TRANSACTIONS: 'No transactions found. Add your first transaction above!'
};
