import { useAuth } from '@/services/auth/context/AuthContext';
import { useFetch } from '@/shared/hooks/useFetch';
import { favoriteApi } from '../api/reviewApi';

/** The studio ids the logged-in user saved. A guest, or a failed call, gives an empty list. */
export function useFavoriteIds() {
  const { isLoggedIn } = useAuth();
  const { data } = useFetch(
    () => (isLoggedIn ? favoriteApi.ids().catch(() => []) : Promise.resolve([])),
    [isLoggedIn],
  );
  return data || [];
}
