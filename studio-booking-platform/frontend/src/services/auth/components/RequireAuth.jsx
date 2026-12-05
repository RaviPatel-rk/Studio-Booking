import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Spinner from '@/shared/components/Spinner';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard. Put it around routes that need a login.
 *  - `roles` (optional): the user needs at least one of these roles.
 * The gateway checks the same rules on the server; this only decides what to show.
 */
export default function RequireAuth({ roles }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <Spinner />;

  if (!user) {
    // Remember the page so the user returns to it after logging in.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.some((role) => user.roles.includes(role))) {
    return <Navigate to="/forbidden" replace />;
  }

  return <Outlet />;
}
