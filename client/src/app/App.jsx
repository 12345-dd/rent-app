import { Route, Routes } from 'react-router';
import { LoginPage, ProtectedRoute } from '../modules/auth';
import { DashboardPage } from '../modules/dashboard';
import { HouseDetailPage, HousesPage } from '../modules/houses';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage } from './NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Everything inside ProtectedRoute requires login. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="houses" element={<HousesPage />} />
          <Route path="houses/:houseId" element={<HouseDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
