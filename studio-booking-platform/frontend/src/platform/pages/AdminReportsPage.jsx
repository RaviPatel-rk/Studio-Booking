import ComingSoon from '@/shared/components/ComingSoon';

/** Route: /admin/reports - revenue and activity reports. */
export default function AdminReportsPage() {
  return (
    <ComingSoon
      title="Reports"
      subtitle="Revenue, bookings and cancellations over time."
      service="booking-service and payment-service (GET /admin/reports/revenue)"
      sprint="section 8.6"
    />
  );
}
