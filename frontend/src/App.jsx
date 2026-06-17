import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './AuthContext';
import { queryClient } from './queryClient';

// Pages
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage'));
const AddTransactionsPage = lazy(() => import('./pages/AddTransactionsPage'));
const AnalysisPage = lazy(() => import('./pages/AnalysisPage'));
const SIPPlanner = lazy(() => import('./pages/SIPPlanner'));
const TaxPlanning = lazy(() => import('./pages/TaxPlanning'));
const InvestmentPlanner = lazy(() => import('./pages/InvestmentPlanner'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'));

// Layouts
import Navbar from './Navbar';
import ErrorBoundary from './components/common/ErrorBoundary';
import ToastProvider from './components/common/ToastProvider';

// Styles
import './index.css';

const AppLoading = ({ message = 'Loading...' }) => (
  <div className="flex min-h-screen items-center justify-center bg-[#020617]">
    <div className="text-center">
      <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-cyan-500/20 border-t-cyan-400" />
      <p className="mt-4 text-slate-400">{message}</p>
    </div>
  </div>
);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <AppLoading />;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Public Route Component (redirect if already authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <AppLoading />;
  }

  return isAuthenticated ? <Navigate to="/" replace /> : children;
};

// App Content with routes
function AppContent() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#090d16] text-white">
      {isAuthenticated && <Navbar />}
      
      <main
        className={
          isAuthenticated
            ? 'mx-auto min-h-screen w-full max-w-[1480px] px-4 pb-10 pt-20 sm:px-5 lg:px-6'
            : 'min-h-screen'
        }
      >
        <Suspense fallback={<AppLoading message="Loading page..." />}>
          <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicRoute>
                <SignupPage />
              </PublicRoute>
            }
          />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <TransactionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/add-transactions"
            element={
              <ProtectedRoute>
                <AddTransactionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analysis"
            element={
              <ProtectedRoute>
                <AnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/investments"
            element={
              <ProtectedRoute>
                <InvestmentPlanner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio"
            element={
              <ProtectedRoute>
                <PortfolioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sip-planner"
            element={
              <ProtectedRoute>
                <SIPPlanner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tax-planning"
            element={
              <ProtectedRoute>
                <TaxPlanning />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

// Main App Component
function App() {
  return (
    <ErrorBoundary>
      <Router>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ToastProvider>
              <AppContent />
            </ToastProvider>
          </AuthProvider>
        </QueryClientProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
