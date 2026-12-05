import { Link } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import { useFetch } from '@/shared/hooks/useFetch';
import { userApi } from '@/services/auth/api/userApi';
import { adminStudioApi } from '@/services/studio/api/adminStudioApi';

/**
 * Route: /admin/dashboard.
 * Real numbers today: users and studios waiting for approval.
 * Booking and payment totals need booking-service and payment-service.
 */
export default function AdminDashboardPage() {
  const users = useFetch(() => userApi.listUsers({ size: 1 }), []);
  const pending = useFetch(() => adminStudioApi.listPending({ size: 1 }), []);

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="What needs attention on the platform." />

      <DataState loading={users.loading || pending.loading} error={users.error || pending.error}>
        <div className="studio-grid">
          <div className="card">
            <h3>Studios waiting for approval</h3>
            <p>
              <strong>{pending.data?.totalElements ?? 0}</strong> waiting. <Link to="/admin/studios/pending">Review them</Link>
            </p>
          </div>
          <div className="card">
            <h3>Users</h3>
            <p>
              <strong>{users.data?.totalElements ?? 0}</strong> accounts. <Link to="/admin/users">Manage users</Link>
            </p>
          </div>
        </div>
      </DataState>

      <div className="coming-soon mt-5">
        <h3>Bookings, payments and revenue</h3>
        <p>These totals appear here once booking-service and payment-service exist.</p>
      </div>
    </>
  );
}
