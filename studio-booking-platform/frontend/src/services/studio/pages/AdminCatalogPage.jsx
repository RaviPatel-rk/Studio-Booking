import PageHeader from '@/shared/components/PageHeader';
import AdminAmenitiesPanel from '../components/AdminAmenitiesPanel';
import AdminCategoriesPanel from '../components/AdminCategoriesPanel';

/** Route: /admin/categories - categories and amenities, the two lists owners choose from. */
export default function AdminCatalogPage() {
  return (
    <>
      <PageHeader title="Categories and amenities" subtitle="These lists are what owners pick from when they add a studio." />
      <AdminCategoriesPanel />
      <AdminAmenitiesPanel />
    </>
  );
}
