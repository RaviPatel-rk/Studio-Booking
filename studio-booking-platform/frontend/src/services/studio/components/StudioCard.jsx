import { Link } from 'react-router-dom';
import { formatLocation, formatPrice } from '@/shared/utils/format';
import FavoriteButton from './FavoriteButton';
import StarRating from './StarRating';

/**
 * One studio in the public search results. `studio` is a StudioSummary from the backend.
 * `favorite` tells whether the heart starts filled; `onFavoriteChange(isFavorite)` is called after a click.
 */
export default function StudioCard({ studio, favorite = false, onFavoriteChange }) {
  // The public detail page works with the slug, which gives a readable link.
  const link = `/studios/${studio.slug || studio.id}`;

  return (
    <Link to={link} className="studio-card">
      <div className="studio-card-media">
        <FavoriteButton
          key={favorite ? 'saved' : 'not-saved'}
          studioId={studio.id}
          initial={favorite}
          onChange={onFavoriteChange}
        />
        {studio.primaryImageUrl ? (
          <img className="studio-card-image" src={studio.primaryImageUrl} alt={studio.name} loading="lazy" />
        ) : (
          <div className="studio-card-image-empty">Photos coming soon</div>
        )}
      </div>

      <div className="studio-card-body">
        <h3 className="studio-card-title">{studio.name}</h3>
        {studio.reviewCount > 0 && (
          <p className="studio-card-rating">
            <StarRating value={studio.avgRating} count={studio.reviewCount} />
          </p>
        )}

        {/* Place and price on one line, the two things being compared when
            someone scans a row of these. */}
        <div className="studio-card-row">
          <p className="studio-card-where">{formatLocation(studio.city, studio.state)}</p>
          <span className="studio-card-price">
            {studio.hourlyPrice === null ? (
              'On request'
            ) : (
              <>
                {/* Hourly rates here are whole rupees, so the trailing .00 is
                    noise in a row of cards being compared at a glance. */}
                {formatPrice(studio.hourlyPrice).replace('.00', '')} <small>/ hr</small>
              </>
            )}
          </span>
        </div>

        {/* Facts row, pinned to the bottom so it lines up across a row of
            cards whatever the title wraps to. */}
        <div className="studio-card-foot">
          {studio.capacity && (
            <span className="studio-card-fact">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20" />
                <circle cx="9.5" cy="7.5" r="3.5" />
                <path d="M19 20v-1.5a4 4 0 0 0-3-3.8" />
              </svg>
              Up to {studio.capacity}
            </span>
          )}
          {studio.categories.slice(0, 1).map((category) => (
            <span key={category} className="studio-card-fact">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="6" width="18" height="13" rx="2.5" />
                <path d="m3 10 18 0" />
              </svg>
              {category}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
