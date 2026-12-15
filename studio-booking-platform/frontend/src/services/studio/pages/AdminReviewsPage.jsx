import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime } from '@/shared/utils/format';
import { reviewApi } from '../api/reviewApi';
import StarRating from '../components/StarRating';

const FILTER_OPTIONS = [
  { value: '', label: 'All reviews' },
  { value: 'VISIBLE', label: 'Visible' },
  { value: 'HIDDEN', label: 'Hidden' },
];

/**
 * Route: /admin/reviews - hide an inappropriate review or show it again.
 * A hidden review disappears from the studio page and from its average rating.
 */
export default function AdminReviewsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useFetch(
    () => reviewApi.listForAdmin({ status: status || undefined, page, size: 20 }),
    [status, page],
  );

  async function setReviewStatus(reviewId, next) {
    setActionError('');
    try {
      await reviewApi.setStatus(reviewId, next);
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  return (
    <>
      <PageHeader title="Reviews" subtitle="Hide a review that breaks the rules. The studio rating is recalculated." />
      <Alert type="error" message={actionError} />
      <FormField
        label="Show"
        name="reviewStatus"
        value={status}
        onChange={(event) => {
          setStatus(event.target.value);
          setPage(0);
        }}
        options={FILTER_OPTIONS}
        className="filter-field"
      />

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="No reviews" message="Nothing matches this filter." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Studio</th>
                  <th>Customer</th>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Posted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data?.content.map((review) => (
                  <tr key={review.id}>
                    <td>{review.studioName || `#${review.studioId}`}</td>
                    <td>{review.customerName || `#${review.customerId}`}</td>
                    <td>
                      <StarRating value={review.rating} />
                    </td>
                    <td>{review.comment || <span className="text-muted">No comment</span>}</td>
                    <td>{formatDateTime(review.createdAt)}</td>
                    <td>
                      {review.status === 'VISIBLE' ? (
                        <Button size="sm" variant="danger" onClick={() => setReviewStatus(review.id, 'HIDDEN')}>
                          Hide
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setReviewStatus(review.id, 'VISIBLE')}>
                          Show again
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </>
  );
}
