import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { AuthProvider } from './context/AuthProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import LoginView from './views/login';
import OnboardingView from './views/onboarding';
import LoadStockView from './views/loadStock';
import { StockView } from './views/stock';
import { DashboardLayout } from './views/dashboard';
import MainView from './views/main';
import ProfileView from './views/profile';
import MessagesView from './views/messages';

export function AppRoutes({
  initialUser = null,
  initialFarmacia = null,
  initialSucursales = [],
  skipBootstrap = false,
}) {
  return (
    <AuthProvider
      initialUser={initialUser}
      initialFarmacia={initialFarmacia}
      initialSucursales={initialSucursales}
      skipBootstrap={skipBootstrap}
    >
      <Routes>
        <Route path="/login" element={<LoginView />} />
        <Route path="/onboarding" element={<OnboardingView />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Navigate to="/main" replace />} />
            <Route path="/main" element={<MainView />} />
            <Route path="/load-stock" element={<LoadStockView />} />
            <Route path="/stock" element={<StockView />} />
            <Route path="/messages" element={<MessagesView />} />
            <Route path="/profile" element={<ProfileView />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/main" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
