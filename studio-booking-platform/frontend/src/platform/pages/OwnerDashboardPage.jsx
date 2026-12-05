import { Link } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import { useFetch } from '@/shared/hooks/useFetch';
import { ownerStudioApi } from '@/services/studio/api/ownerStudioApi';

/**
 * Route: /owner/dashboard.
 * Only the studio count is real today. Bookings, revenue, occupancy and cancellations
 * (section 3.8 of the PDF) need booking-service and payment-service.
 */
export default function OwnerDashboardPage() {
  const { data, loading, error } = useFetch(() => ownerStudioApi.list({ size: 1 }), []);

  return (
    <>
      <PageHeader title="Owner dashboard" subtitle="An overview of your studios and bookings." />

      <DataState loading={loading} error={error}>
        <div className="card">
          <h3>Your studios</h3>
          <p>
            You have <strong>{data?.totalElements ?? 0}</strong> studio listing(s).{' '}
            <Link to="/owner/studios">Manage studios</Link>
          </p>
        </div>
      </DataState>

      <div className="coming-soon mt-5">
        <h3>Bookings and revenue</h3>
        <p>Today's bookings, monthly revenue, occupancy and cancellations appear here once booking-service and payment-service exist.</p>
      </div>
    </>
  );
}
