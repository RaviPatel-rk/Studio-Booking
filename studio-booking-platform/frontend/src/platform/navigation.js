/**
 * Sidebar menus for the owner and admin dashboards.
 * The routes come from section 10 of the PDF. Adding a page means adding a line here and a route in the service folder.
 */
export const OWNER_MENU = [
  { to: '/owner/dashboard', label: 'Dashboard' },
  { to: '/owner/studios', label: 'Studios' },
  { to: '/owner/calendar', label: 'Calendar' },
  { to: '/owner/bookings', label: 'Bookings' },
  { to: '/owner/earnings', label: 'Earnings' },
  { to: '/owner/payouts', label: 'Payouts' },
  { to: '/owner/settings', label: 'Settings' },
];

export const ADMIN_MENU = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/studios', label: 'Studios' },
  { to: '/admin/studios/pending', label: 'Pending approval' },
  { to: '/admin/add-ons', label: 'Add-ons' },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/refunds', label: 'Refunds' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/commission', label: 'Commission' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/settings', label: 'Settings' },
];
