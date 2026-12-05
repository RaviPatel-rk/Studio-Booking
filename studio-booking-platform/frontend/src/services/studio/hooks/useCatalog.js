import { useFetch } from '@/shared/hooks/useFetch';
import { publicStudioApi } from '../api/publicStudioApi';

/** Loads the active categories and the amenities that studio search and the studio form need. */
export function useCatalog() {
  const categories = useFetch(() => publicStudioApi.listCategories(), []);
  const amenities = useFetch(() => publicStudioApi.listAmenities(), []);

  return {
    categories: categories.data ?? [],
    amenities: amenities.data ?? [],
    loading: categories.loading || amenities.loading,
    error: categories.error || amenities.error,
  };
}
