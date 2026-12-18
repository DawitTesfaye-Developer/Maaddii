import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import OrderBoardPage from './pages/OrderBoardPage';
import StorefrontPage from './pages/StorefrontPage';
import HistoryPage from './pages/HistoryPage';
import './index.css';
import ReviewsPage from './pages/ReviewsPage';
import PayoutsPage from './pages/PayoutsPage';
import MenuEditorPage from './pages/MenuEditorPage';
import AnalyticsPage from './pages/AnalyticsPage';


const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false, retry: 1 } },
});

function Protected({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="p-6 text-slate-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function Routes_() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<OrderBoardPage />} />
        <Route path="/storefront" element={<StorefrontPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/payouts" element={<PayoutsPage />} />
        <Route path="/menu" element={<MenuEditorPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes_ />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>
);