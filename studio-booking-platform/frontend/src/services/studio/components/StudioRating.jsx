import { getStudioRating, isTopRated } from '../ratings';

/** A five-pointed star, filled by `fill` from 0 to 1 via a clip. */
function Star({ fill, id }) {
  const clip = `star-${id}`;
  return (
    <svg className="rating-star" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x="0" y="0" width={24 * fill} height="24" />
        </clipPath>
      </defs>
      <path className="rating-star-bg" d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.4l-5.8 3.05 1.1-6.47-4.7-4.58 6.5-.95z" />
      <path
        className="rating-star-fill"
        clipPath={`url(#${clip})`}
        d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.4l-5.8 3.05 1.1-6.47-4.7-4.58 6.5-.95z"
      />
    </svg>
  );
}

/**
 * A studio's star rating. `variant="compact"` is the number and one star for a
 * card row; `variant="full"` draws all five stars for the detail page. A studio
 * with no reviews yet shows "New" rather than a zero, which would read as bad.
 */
export default function StudioRating({ studio, variant = 'compact' }) {
  const rating = getStudioRating(studio);

  if (rating.count === 0) {
    return <span className="rating rating-new">New</span>;
  }

  const reviews = `${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`;

  if (variant === 'compact') {
    return (
      <span className="rating" title={`${rating.average.toFixed(1)} from ${reviews}`}>
        <Star fill={1} id="c" />
        <span className="rating-value">{rating.average.toFixed(1)}</span>
        <span className="rating-count">({rating.count})</span>
      </span>
    );
  }

  return (
    <span className="rating rating-full">
      <span className="rating-stars" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} id={`f${i}`} fill={Math.max(0, Math.min(1, rating.average - i))} />
        ))}
      </span>
      <span className="rating-value">{rating.average.toFixed(1)}</span>
      <span className="rating-count">{reviews}</span>
    </span>
  );
}

/** The "Top rated" ribbon. Renders nothing unless the studio clears the gate. */
export function TopRatedBadge({ studio }) {
  if (!isTopRated(getStudioRating(studio))) return null;
  return (
    <span className="top-rated" title="Rated 4.0 and above across several shoots">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.4l-5.8 3.05 1.1-6.47-4.7-4.58 6.5-.95z" />
      </svg>
      Top rated
    </span>
  );
}
