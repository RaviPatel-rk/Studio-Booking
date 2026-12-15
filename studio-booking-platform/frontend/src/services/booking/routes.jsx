import { Route } from 'react-router-dom';
import AdminBookingsPage from './pages/AdminBookingsPage';
import BookingDetailPage from './pages/BookingDetailPage';
import BookingSuccessPage from './pages/BookingSuccessPage';
import CheckoutPage from './pages/CheckoutPage';
import MyBookingsPage from './pages/MyBookingsPage';
import OwnerBookingsPage from './pages/OwnerBookingsPage';
import NotificationsPage from './pages/NotificationsPage';
import OwnerCalendarPage from './pages/OwnerCalendarPage';

/** Customer pages (login needed). All are skeletons until booking-service exists. */
export const bookingCustomerRoutes = [
  <Route key="checkout" path="/checkout/:bookingId" element={<CheckoutPage />} />,
  <Route key="success" path="/booking/success/:bookingId" element={<BookingSuccessPage />} />,
  <Route key="mine" path="/account/bookings" element={<MyBookingsPage />} />,
  <Route key="detail" path="/account/bookings/:id" element={<BookingDetailPage />} />,
  <Route key="notifications" path="/account/notifications" element={<NotificationsPage />} />,
];

export const bookingOwnerRoutes = [
  <Route key="bookings" path="/owner/bookings" element={<OwnerBookingsPage />} />,
  <Route key="calendar" path="/owner/calendar" element={<OwnerCalendarPage />} />,
];

export const bookingAdminRoutes = [<Route key="bookings" path="/admin/bookings" element={<AdminBookingsPage />} />];
