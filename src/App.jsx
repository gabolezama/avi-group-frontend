import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoadStockView from './views/loadStock';
import { StockView } from './views/stock';
import { DashboardLayout } from './views/dashboard';
import MainView from './views/main';
import ProfileView from './views/profile';
import MessagesView from './views/messages';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/load-stock" element={<LoadStockView />} />
          <Route path="/stock" element={<StockView />} />
          <Route path="/main" element={<MainView />} />
          <Route path="/messages" element={<MessagesView />} />
          <Route path="/profile" element={<ProfileView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}