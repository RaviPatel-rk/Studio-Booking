import { Route } from 'react-router-dom';
import AdminPaymentsPage from './pages/AdminPaymentsPage';
import AdminRefundsPage from './pages/AdminRefundsPage';
import OwnerEarningsPage from './pages/OwnerEarningsPage';
import OwnerPayoutsPage from './pages/OwnerPayoutsPage';

export const paymentOwnerRoutes = [
  <Route key="earnings" path="/owner/earnings" element={<OwnerEarningsPage />} />,
  <Route key="payouts" path="/owner/payouts" element={<OwnerPayoutsPage />} />,
];

export const paymentAdminRoutes = [
  <Route key="payments" path="/admin/payments" element={<AdminPaymentsPage />} />,
  <Route key="refunds" path="/admin/refunds" element={<AdminRefundsPage />} />,
];
