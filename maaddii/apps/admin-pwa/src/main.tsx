import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import ErrorBoundary from './components/ErrorBoundary';
import OfflineBanner from './components/OfflineBanner';
import RealtimeWatcher from './components/RealtimeWatcher';
import Layout from './components/Layout';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import LiveOpsPage from './pages/LiveOpsPage';
import OrdersPage from './pages/OrdersPage';
import MerchantsPage from './pages/MerchantsPage';
import MerchantDetailPage from './pages/MerchantDetailPage';
import RidersPage from './pages/RidersPage';
import RiderDetailPage from './pages/RiderDetailPage';
import FinancePage from './pages/FinancePage';
import AnalyticsPage from './pages/AnalyticsPage';
import AuditLogPage from './pages/AuditLogPage';
import SettingsPage from './pages/SettingsPage';
import HealthPage from './pages/HealthPage';
import NotFoundPage from './pages/NotFoundPage';
import './index.css';
import PayoutsPage from './pages/PayoutsPage';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="p-6 text-slate-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  useKeyboardShortcuts();
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<ErrorBoundary><OverviewPage /></ErrorBoundary>} />
        <Route path="/live" element={<ErrorBoundary><LiveOpsPage /></ErrorBoundary>} />
        <Route path="/orders" element={<ErrorBoundary><OrdersPage /></ErrorBoundary>} />
        <Route path="/merchants" element={<ErrorBoundary><MerchantsPage /></ErrorBoundary>} />
        <Route path="/merchants/:id" element={<ErrorBoundary><MerchantDetailPage /></ErrorBoundary>} />
        <Route path="/riders" element={<ErrorBoundary><RidersPage /></ErrorBoundary>} />
        <Route path="/riders/:id" element={<ErrorBoundary><RiderDetailPage /></ErrorBoundary>} />
        <Route path="/finance" element={<ErrorBoundary><FinancePage /></ErrorBoundary>} />
        <Route path="/analytics" element={<ErrorBoundary><AnalyticsPage /></ErrorBoundary>} />
        <Route path="/audit" element={<ErrorBoundary><AuditLogPage /></ErrorBoundary>} />
        <Route path="/settings" element={<ErrorBoundary><SettingsPage /></ErrorBoundary>} />
        <Route path="/health" element={<ErrorBoundary><HealthPage /></ErrorBoundary>} />
        <Route path="*" element={<NotFoundPage />} />
        <Route path="/payouts" element={<PayoutsPage />} />
      </Route>
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <OfflineBanner />
          <RealtimeWatcher />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>
);