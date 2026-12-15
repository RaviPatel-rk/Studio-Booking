import { useState } from 'react';
import { Link } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import { useFetch } from '@/shared/hooks/useFetch';
import { favoriteApi } from '../api/reviewApi';
import StudioCard from '../components/StudioCard';

/** Route: /account/favorites - the studios the caller saved. Clicking a filled heart removes the card. */
export default function FavoritesPage() {
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useFetch(() => favoriteApi.list({ page, size: 12 }), [page]);

  return (
    <>
      <PageHeader title="Saved spaces" subtitle="Spaces you saved to come back to." />
      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="Nothing saved yet" message="Tap the heart on a space to save it here.">
            <Link to="/studios">Find a space</Link>
          </EmptyState>
        ) : (
          <div className="studio-grid">
            {data?.content.map((studio) => (
              <StudioCard
                key={studio.id}
                studio={studio}
                favorite
                onFavoriteChange={(isFavorite) => {
                  if (!isFavorite) reload();
                }}
              />
            ))}
          </div>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </>
  );
}
