import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@/shared/components/Button';
import CheckboxGroup from '@/shared/components/CheckboxGroup';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import { PAGE_SIZE } from '@/shared/constants';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useFetch } from '@/shared/hooks/useFetch';
import { publicStudioApi } from '../api/publicStudioApi';
import StudioCard from '../components/StudioCard';
import { useCatalog } from '../hooks/useCatalog';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name (A to Z)' },
];

const EMPTY_FILTERS = { q: '', city: '', category: '', minCapacity: '', minPrice: '', maxPrice: '', sort: 'newest' };

/**
 * Route: /studios - public search.
 * Not available yet because the backend has no rating or booking data:
 * rating / popularity sort and the "available on this date" filter.
 */
export default function StudioSearchPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [amenityIds, setAmenityIds] = useState([]);
  const [page, setPage] = useState(0);
  const catalog = useCatalog();

  // Wait until typing stops so every key press does not call the server.
  const typedText = useDebouncedValue(
    `${filters.q}|${filters.city}|${filters.minCapacity}|${filters.minPrice}|${filters.maxPrice}`,
  );

  const { data, loading, error } = useFetch(
    () =>
      publicStudioApi.search({
        ...filters,
        amenities: amenityIds,
        page,
        size: PAGE_SIZE,
      }),
    [typedText, filters.category, filters.sort, amenityIds, page],
  );

  function handleFilterChange(event) {
    setFilters((previous) => ({ ...previous, [event.target.name]: event.target.value }));
    setPage(0);
  }

  function handleAmenityChange(ids) {
    setAmenityIds(ids);
    setPage(0);
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setAmenityIds([]);
    setPage(0);
  }

  const categoryOptions = [
    { value: '', label: 'All categories' },
    ...catalog.categories.map((category) => ({ value: category.name, label: category.name })),
  ];

  return (
    <>
      <PageHeader title="Find a studio" subtitle="Photography, music, podcasts, dance and more across India." />

      <div className="card">
        <div className="search-filters">
          <FormField label="Name" name="q" value={filters.q} onChange={handleFilterChange} placeholder="Search by name" />
          <FormField label="City" name="city" value={filters.city} onChange={handleFilterChange} placeholder="e.g. Noida" />
          <FormField label="Category" name="category" value={filters.category} onChange={handleFilterChange} options={categoryOptions} />
          <FormField
            label="Minimum capacity"
            name="minCapacity"
            type="number"
            min={1}
            value={filters.minCapacity}
            onChange={handleFilterChange}
          />
          <FormField
            label="Min price per hour (₹)"
            name="minPrice"
            type="number"
            min={0}
            value={filters.minPrice}
            onChange={handleFilterChange}
          />
          <FormField
            label="Max price per hour (₹)"
            name="maxPrice"
            type="number"
            min={0}
            value={filters.maxPrice}
            onChange={handleFilterChange}
          />
          <FormField label="Sort by" name="sort" value={filters.sort} onChange={handleFilterChange} options={SORT_OPTIONS} />
          <div className="field">
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </div>

        {catalog.amenities.length > 0 && (
          <div className="filter-amenities">
            <CheckboxGroup
              legend="Amenities (studio must have all)"
              items={catalog.amenities.map((amenity) => ({ id: amenity.id, label: amenity.name }))}
              selectedIds={amenityIds}
              onChange={handleAmenityChange}
            />
          </div>
        )}
      </div>

      <div className="mt-5">
        <DataState loading={loading} error={error}>
          {data?.content.length === 0 ? (
            <EmptyState title="No studios found" message="Try fewer filters or a different city.">
              <Link to="/studios" onClick={clearFilters}>
                Show all studios
              </Link>
            </EmptyState>
          ) : (
            <>
              <p className="text-muted">{data?.totalElements} studios found</p>
              <div className="studio-grid">
                {data?.content.map((studio) => (
                  <StudioCard key={studio.id} studio={studio} />
                ))}
              </div>
              <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
            </>
          )}
        </DataState>
      </div>
    </>
  );
}
