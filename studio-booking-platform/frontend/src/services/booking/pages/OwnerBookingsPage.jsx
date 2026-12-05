import ComingSoon from '@/shared/components/ComingSoon';

/** Route: /owner/bookings - bookings received by the owner's studios. */
export default function OwnerBookingsPage() {
  return (
    <ComingSoon
      title="Bookings"
      subtitle="Upcoming and today's bookings for your studios."
      service="booking-service"
      sprint="sprint 8"
    />
  );
}
