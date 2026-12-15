import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/services/auth/context/AuthContext';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import Pagination from '@/shared/components/Pagination';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatDateTime } from '@/shared/utils/format';
import { reviewApi } from '../api/reviewApi';
import StarRating from './StarRating';

/**
 * Reviews of one studio: the average, the list, and a form for a customer who has a COMPLETED booking here.
 * The backend decides who may review (one review per booking), the form only offers the likely candidates.
 */
export default function ReviewsSection({ studio }) {
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useFetch(
    () => reviewApi.list(studio.id, { page, size: 5 }),
    [studio.id, page],
  );

  return (
    <section className="card" id="reviews">
      <h2 className="card-title">Reviews</h2>
      <p className="review-summary">
        <StarRating value={studio.avgRating} count={studio.reviewCount} />
      </p>

      <ReviewForm studio={studio} onSaved={() => { setPage(0); reload(); }} />

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <p className="text-muted">Nobody has reviewed this space yet.</p>
        ) : (
          <ul className="review-list">
            {data?.content.map((review) => (
              <li key={review.id} className="review">
                <div className="row row-between">
                  <strong>{review.customerName || `Guest #${review.customerId}`}</strong>
                  <span className="text-muted">{formatDateTime(review.createdAt)}</span>
                </div>
                <StarRating value={review.rating} />
                {review.comment && <p className="review-comment">{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </section>
  );
}

function ReviewForm({ studio, onSaved }) {
  const { isLoggedIn } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    return (
      <p className="field-hint">
        <Link to="/login" state={{ from: location }}>
          Log in
        </Link>{' '}
        to review a space you have booked.
      </p>
    );
  }
  return <LoggedInReviewForm studio={studio} onSaved={onSaved} />;
}

function LoggedInReviewForm({ studio, onSaved }) {
  const { data: completed } = useFetch(
    () => bookingApi.listMine({ status: 'COMPLETED', size: 50 }).catch(() => ({ content: [] })),
    [studio.id],
  );
  const bookings = (completed?.content || []).filter((booking) => booking.studioId === studio.id);

  const [bookingId, setBookingId] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);
  const [ratingError, setRatingError] = useState('');

  const { submit, submitting, error } = useSubmit(async () => {
    await reviewApi.create(studio.id, {
      bookingId: Number(bookingId || bookings[0].id),
      rating,
      comment: comment.trim() || null,
    });
    setDone(true);
    setRating(0);
    setComment('');
    onSaved();
  });

  if (bookings.length === 0) {
    return <p className="field-hint">You can review this space after a completed booking.</p>;
  }

  return (
    <form
      className="review-form"
      onSubmit={(event) => {
        event.preventDefault();
        setDone(false);
        if (!rating) {
          setRatingError('Pick a rating from 1 to 5 stars.');
          return;
        }
        setRatingError('');
        submit();
      }}
    >
      <h3>Write a review</h3>
      <Alert type="error" message={ratingError || error} />
      <Alert type="success" message={done ? 'Thank you, your review is published.' : ''} />
      <FormField
        label="Booking"
        name="reviewBooking"
        value={bookingId || bookings[0].id}
        onChange={(event) => setBookingId(event.target.value)}
        options={bookings.map((booking) => ({
          value: booking.id,
          label: `#${booking.id}, ${formatDateTime(booking.startTime, booking.timezone)}`,
        }))}
      />
      <div className="field">
        <span className="field-label">Your rating</span>
        <StarRating value={rating} onChange={setRating} />
      </div>
      <FormField
        label="Comment (optional)"
        name="reviewComment"
        as="textarea"
        rows={3}
        maxLength={2000}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Sending...' : 'Post review'}
      </Button>
    </form>
  );
}
