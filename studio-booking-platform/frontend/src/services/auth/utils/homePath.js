import { ROLES } from '@/shared/constants';

/** Where a user lands after logging in when no page was asked for. Admin first, then owner. */
export function homePathFor(user) {
  if (user?.roles?.includes(ROLES.ADMIN)) return '/admin/dashboard';
  if (user?.roles?.includes(ROLES.OWNER)) return '/owner/dashboard';
  return '/';
}
