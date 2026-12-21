import { Route, Routes } from 'react-router';
import { LoginPage, ProtectedRoute } from '../modules/auth';
import { BillingPage, BillPage } from '../modules/billing';
import { DashboardPage, ReportPage } from '../modules/dashboard';
import { HouseDetailPage, HousesPage } from '../modules/houses';
import { MoveInPage, PastTenantsPage, TenancyDetailPage, TenantsPage } from '../modules/tenancies';
import { MoveOutPage } from '../modules/moveout';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage } from './NotFoundPage';
import { PaymentsPage } from '../modules/payments';
import { InstallPage } from '../shared/pwa/InstallPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* Public: the link to send the family to install the app. */}
      <Route path="/install" element={<InstallPage />} />

      {/* Everything inside ProtectedRoute requires login. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="houses" element={<HousesPage />} />
          <Route path="houses/:houseId" element={<HouseDetailPage />} />
          <Route path="houses/:houseId/rooms/:roomId/move-in" element={<MoveInPage />} />
          <Route path="tenants" element={<TenantsPage />} />
          <Route path="tenants/:tenancyId" element={<TenancyDetailPage />} />
          <Route path="tenants/:tenancyId/move-out" element={<MoveOutPage />} />
          <Route path="past-tenants" element={<PastTenantsPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="bills/:billId" element={<BillPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="report" element={<ReportPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
