import ComingSoon from '@/shared/components/ComingSoon';

/** Route: /admin/commission - platform fee and commission settings. */
export default function AdminCommissionPage() {
  return (
    <ComingSoon
      title="Commission"
      subtitle="Set the platform fee charged on completed bookings."
      service="payment-service (commission rules)"
      sprint="section 3.9"
    />
  );
}
