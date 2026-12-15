import { Route, Routes } from 'react-router-dom';
import { ROLES } from '@/shared/constants';
import RequireAuth from '@/services/auth/components/RequireAuth';
import { accountRoutes, authAdminRoutes, authPublicRoutes } from '@/services/auth/routes';
import { bookingAdminRoutes, bookingCustomerRoutes, bookingOwnerRoutes } from '@/services/booking/routes';
import { paymentAdminRoutes, paymentOwnerRoutes } from '@/services/payment/routes';
import {
  studioAdminRoutes,
  studioCustomerRoutes,
  studioOwnerRoutes,
  studioPublicRoutes,
} from '@/services/studio/routes';
import AdminCommissionPage from './pages/AdminCommissionPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminReportsPage from './pages/AdminReportsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';
import ForbiddenPage from './pages/ForbiddenPage';
import HomePage from './pages/HomePage';
import LandingPage from './pages/LandingPage';
import NotFoundPage from './pages/NotFoundPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import OwnerSettingsPage from './pages/OwnerSettingsPage';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import { ADMIN_MENU, OWNER_MENU } from './navigation';

/**
 * The whole route table. Each service folder owns its own pages and exports its routes;
 * this file only decides who may open them:
 *   public        - everyone
 *   RequireAuth   - any logged-in user
 *   roles OWNER   - the owner dashboard    roles ADMIN - the admin panel
 * The gateway repeats the same checks on the server, so hiding a page here is only about what to show.
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/list-your-studio" element={<HomePage />} />
        {studioPublicRoutes}
        {authPublicRoutes}
        <Route path="/forbidden" element={<ForbiddenPage />} />

        {/* Any logged-in user */}
        <Route element={<RequireAuth />}>
          {accountRoutes}
          {bookingCustomerRoutes}
          {studioCustomerRoutes}
        </Route>

        {/* Studio owner dashboard */}
        <Route element={<RequireAuth roles={[ROLES.OWNER]} />}>
          <Route element={<DashboardLayout title="Owner" menu={OWNER_MENU} />}>
            <Route path="/owner" element={<OwnerDashboardPage />} />
            <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
            <Route path="/owner/settings" element={<OwnerSettingsPage />} />
            {studioOwnerRoutes}
            {bookingOwnerRoutes}
            {paymentOwnerRoutes}
          </Route>
        </Route>

        {/* Admin panel */}
        <Route element={<RequireAuth roles={[ROLES.ADMIN]} />}>
          <Route element={<DashboardLayout title="Admin" menu={ADMIN_MENU} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/commission" element={<AdminCommissionPage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
            {authAdminRoutes}
            {studioAdminRoutes}
            {bookingAdminRoutes}
            {paymentAdminRoutes}
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
