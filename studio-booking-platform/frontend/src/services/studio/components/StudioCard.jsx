import { Link } from 'react-router-dom';
import { formatLocation, formatPrice } from '@/shared/utils/format';

/** One studio in the public search results. `studio` is a StudioSummary from the backend. */
export default function StudioCard({ studio }) {
  // The public detail page works with the slug, which gives a readable link.
  const link = `/studios/${studio.slug || studio.id}`;

  return (
    <Link to={link} className="studio-card">
      <div className="studio-card-media">
        {studio.primaryImageUrl ? (
          <img className="studio-card-image" src={studio.primaryImageUrl} alt={studio.name} loading="lazy" />
        ) : (
          <div className="studio-card-image-empty">Photos coming soon</div>
        )}
      </div>

      <div className="studio-card-body">
        <h3 className="studio-card-title">{studio.name}</h3>
        <p className="studio-card-where">{formatLocation(studio.city, studio.state)}</p>

        <div className="studio-card-meta">
          {studio.capacity && <span className="badge">Up to {studio.capacity} people</span>}
          {studio.categories.slice(0, 2).map((category) => (
            <span key={category} className="badge badge-brand">
              {category}
            </span>
          ))}
        </div>

        <div className="studio-card-foot">
          <span className="studio-card-price">
            {studio.hourlyPrice === null ? (
              'Price on request'
            ) : (
              <>
                <span className="studio-card-price-from">From</span>
                {formatPrice(studio.hourlyPrice)} <small>/ hour</small>
              </>
            )}
          </span>
        </div>
      </div>
    </Link>
  );
}
