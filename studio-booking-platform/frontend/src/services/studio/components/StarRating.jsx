/**
 * Shows a rating as filled stars. Pass `onChange` to make it a picker (used by the review form).
 * `count` is the number of reviews; 0 shows "No reviews yet" instead of five empty stars.
 */
export default function StarRating({ value = 0, count, onChange }) {
  if (!onChange && count === 0) {
    return <span className="text-muted">No reviews yet</span>;
  }

  const rounded = Math.round(Number(value));
  return (
    <span className="stars" aria-label={`${Number(value).toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rounded;
        return onChange ? (
          <button
            key={star}
            type="button"
            className={filled ? 'star star-on star-btn' : 'star star-btn'}
            onClick={() => onChange(star)}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
          >
            ★
          </button>
        ) : (
          <span key={star} className={filled ? 'star star-on' : 'star'} aria-hidden="true">
            ★
          </span>
        );
      })}
      {count !== undefined && (
        <span className="stars-text">
          {Number(value).toFixed(1)} ({count})
        </span>
      )}
    </span>
  );
}
