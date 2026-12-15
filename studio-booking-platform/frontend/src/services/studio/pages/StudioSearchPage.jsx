import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import CheckboxGroup from '@/shared/components/CheckboxGroup';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import LocationPicker from '@/shared/components/LocationPicker';
import Pagination from '@/shared/components/Pagination';
import { DISTRICTS, PAGE_SIZE, SHOOT_TYPES, SPACE_TYPES } from '@/shared/constants';
import { useClickOutside } from '@/shared/hooks/useClickOutside';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useFetch } from '@/shared/hooks/useFetch';
import { useLocationPreference } from '@/shared/hooks/useLocationPreference';
import { useSeo } from '@/shared/hooks/useSeo';
import { publicStudioApi } from '../api/publicStudioApi';
import StudioCard from '../components/StudioCard';
import { useCatalog } from '../hooks/useCatalog';
import { useFavoriteIds } from '../hooks/useFavoriteIds';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'rating', label: 'Best rated' },
  { value: 'name', label: 'Name (A to Z)' },
];

/**
 * Route: /studios - public search. Every filter lives in the URL, so a result
 * list can be linked, shared and reopened.
 *
 * Still waiting on the backend: sort by price, the availability filter
 * (no cross-studio availability search yet), and `space`, which has
 * no column on studio-service - see SPACE_TYPES.
 */
export default function StudioSearchPage() {
  const [params, setParams] = useSearchParams();
  const [amenityIds, setAmenityIds] = useState([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [whereOpen, setWhereOpen] = useState(false);
  const catalog = useCatalog();
  const favoriteIds = useFavoriteIds();
  const { belt, choose } = useLocationPreference();

  const closeWhere = useCallback(() => setWhereOpen(false), []);
  const whereRef = useClickOutside(whereOpen, closeWhere);

  const citiesParam = params.get('cities');
  const cities = useMemo(() => (citiesParam || '').split(',').filter(Boolean), [citiesParam]);
  const shoot = params.get('shoot') || '';
  const space = params.get('space') || '';
  const page = Number(params.get('page') || 0);
  const filters = {
    q: params.get('q') || '',
    minCapacity: params.get('minCapacity') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    sort: params.get('sort') || 'newest',
  };

  // A shoot type is a producer-facing label; the backend filters on category.
  const category = SHOOT_TYPES.find((type) => type.value === shoot)?.category || '';

  const typedText = useDebouncedValue(
    `${filters.q}|${filters.minCapacity}|${filters.minPrice}|${filters.maxPrice}`,
  );

  const { data, loading, error } = useFetch(
    () =>
      publicStudioApi.search({
        ...filters,
        category,
        cities,
        amenities: amenityIds,
        page,
        size: PAGE_SIZE,
      }),
    [typedText, category, cities.join(','), filters.sort, amenityIds, page],
  );

  /*
   * Keeping this page and the navbar's location control in step.
   *
   * Every filter here lives in the URL so a result list can be shared, and the
   * belt lives in localStorage so the site opens on your area. Those are two
   * stores of the same fact, and nothing reconciled them: arriving by the
   * "Find a space" link, which is a plain /studios with no query, left the
   * navbar reading "Lonavala" over a list of every space in the catalogue.
   *
   * On arrival, a URL with nothing to say about location adopts the belt. From
   * then on the URL leads and the belt follows it, so changing the location
   * here, or clearing it, or opening somebody else's shared link, all end with
   * the two agreeing. The one lossy step is a multi-belt selection: the navbar
   * can only show one, so it shows none rather than picking a favourite.
   */
  const seeded = useRef(false);
  const citiesKey = cities.join(',');

  useEffect(() => {
    const single = cities.length === 1 ? cities[0] : '';
    if (single === belt) return;

    if (!seeded.current && citiesParam === null && belt) {
      seeded.current = true;
      const next = new URLSearchParams(params);
      next.set('cities', belt);
      setParams(next, { replace: true });
      return;
    }
    seeded.current = true;
    choose(single);
    // `params` and `setParams` are deliberately out: this runs on a change of
    // location, not on a change of any other filter in the query string.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citiesKey, belt]);

  /** Writes one filter into the URL and resets paging. */
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value === '' || value === null || value === undefined) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setParams(next, { replace: true });
  }

  function toggleCity(value) {
    const next = cities.includes(value) ? cities.filter((city) => city !== value) : [...cities, value];
    update('cities', next.join(','));
  }

  function clearAll() {
    setParams(new URLSearchParams(), { replace: true });
    setAmenityIds([]);
  }

  const whereLabel =
    cities.length === 0
      ? 'All locations'
      : cities.length === 1
        ? DISTRICTS.find((d) => d.value === cities[0])?.label || cities[0]
        : `${cities.length} locations`;

  const hasFilters = cities.length > 0 || shoot || space || amenityIds.length > 0 || Object.values(filters).some((value) => value && value !== 'newest');

  // A filtered search is a landing page in its own right, so the title and
  // description describe the filter rather than repeating a generic one.
  const shootLabel = SHOOT_TYPES.find((type) => type.value === shoot)?.label;
  const placeLabel = cities.length === 1 ? DISTRICTS.find((d) => d.value === cities[0])?.label : null;
  const seoTitle = [shootLabel ? `${shootLabel} locations` : 'Shoot locations and studios', placeLabel ? `in ${placeLabel}` : 'across the Mumbai region']
    .filter(Boolean)
    .join(' ');

  useSeo({
    title: seoTitle,
    description: `Compare ${shootLabel ? `${shootLabel.toLowerCase()} ` : ''}studios and shoot locations${
      placeLabel ? ` in ${placeLabel}` : ' across Mumbai, Thane, Navi Mumbai, Panvel, Lonavala, Karjat and Alibaug'
    }. Hourly rates, real availability and instant booking.`,
  });

  return (
    <>
      {/* Sticky filter bar ------------------------------------------------ */}
      <div className="filter-bar full-bleed">
        <div className="container filter-row">
          <input
            className="input"
            style={{ maxWidth: 260 }}
            placeholder="Search by name"
            value={filters.q}
            onChange={(event) => update('q', event.target.value)}
            aria-label="Search by name"
          />

          <div className="picker" ref={whereRef}>
            <Button variant={cities.length ? 'secondary' : 'outline'} onClick={() => setWhereOpen((open) => !open)}>
              {whereLabel} ▾
            </Button>
            {whereOpen && (
              <div className="sb-pop">
                <LocationPicker
                  selected={cities}
                  onToggle={toggleCity}
                  onClear={() => update('cities', '')}
                  onDone={closeWhere}
                />
              </div>
            )}
          </div>

          <div className="filter-sep" />

          <div className="chip-row chip-scroll" style={{ flex: 1 }}>
            {SHOOT_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                className={shoot === type.value ? 'chip is-active' : 'chip'}
                onClick={() => update('shoot', shoot === type.value ? '' : type.value)}
              >
                {type.label}
              </button>
            ))}
          </div>

          <Button variant={moreOpen ? 'secondary' : 'outline'} onClick={() => setMoreOpen((open) => !open)}>
            Filters
          </Button>
          {hasFilters && (
            <Button variant="ghost" onClick={clearAll}>
              Clear all
            </Button>
          )}
        </div>

        {moreOpen && (
          <div className="container">
            <div className="drawer-panel">
              <FormField
                label="Minimum capacity"
                name="minCapacity"
                type="number"
                min={1}
                value={filters.minCapacity}
                onChange={(event) => update('minCapacity', event.target.value)}
              />
              <FormField
                label="Min price per hour (₹)"
                name="minPrice"
                type="number"
                min={0}
                value={filters.minPrice}
                onChange={(event) => update('minPrice', event.target.value)}
              />
              <FormField
                label="Max price per hour (₹)"
                name="maxPrice"
                type="number"
                min={0}
                value={filters.maxPrice}
                onChange={(event) => update('maxPrice', event.target.value)}
              />
              <FormField
                label="Space type"
                name="space"
                value={space}
                onChange={(event) => update('space', event.target.value)}
                options={[{ value: '', label: 'Any' }, ...SPACE_TYPES.map((type) => ({ value: type.value, label: type.label }))]}
              />
              <FormField
                label="Sort by"
                name="sort"
                value={filters.sort}
                onChange={(event) => update('sort', event.target.value)}
                options={SORT_OPTIONS}
              />
            </div>

            {catalog.amenities.length > 0 && (
              <CheckboxGroup
                legend="Must have"
                items={catalog.amenities.map((amenity) => ({ id: amenity.id, label: amenity.name }))}
                selectedIds={amenityIds}
                onChange={setAmenityIds}
              />
            )}
          </div>
        )}
      </div>

      {/* Results ----------------------------------------------------------- */}
      <div style={{ paddingTop: 'var(--space-6)' }}>
        {space && (
          <Alert
            type="info"
            message="Studio and live-location are shown for browsing only. Studio-service has no space type yet, so this filter does not narrow the list."
          />
        )}

        <DataState loading={loading} error={error}>
          <div className="results-head">
            <p className="results-count">
              <strong>{data?.totalElements ?? 0}</strong> {data?.totalElements === 1 ? 'space' : 'spaces'}
              {cities.length > 0 && ` in ${whereLabel}`}
            </p>
          </div>

          {data?.content.length === 0 ? (
            <EmptyState title="Nothing matches that yet" message="Try fewer filters, another district, or a wider date.">
              <Link to="/studios" onClick={clearAll}>
                Show all spaces
              </Link>
            </EmptyState>
          ) : (
            <>
              <div className="studio-grid">
                {data?.content.map((studio) => (
                  <StudioCard key={studio.id} studio={studio} favorite={favoriteIds.includes(studio.id)} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={data?.totalPages}
                onChange={(next) => {
                  const updated = new URLSearchParams(params);
                  updated.set('page', next);
                  setParams(updated, { replace: true });
                }}
              />
            </>
          )}
        </DataState>
      </div>
    </>
  );
}
