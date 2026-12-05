import ComingSoon from '@/shared/components/ComingSoon';

/** Route: /admin/refunds - start refunds and follow their status. */
export default function AdminRefundsPage() {
  return (
    <ComingSoon
      title="Refunds"
      subtitle="Refund requests and their status."
      service="payment-service"
      sprint="sprint 10"
    />
  );
}
