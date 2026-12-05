import { Link } from 'react-router-dom';
import { formatLocation, formatPrice } from '@/shared/utils/format';

/** One studio in the public search results. `studio` is a StudioSummary from the backend. */
export default function StudioCard({ studio }) {
  // The public detail page works with the slug, which gives a readable link.
  const link = `/studios/${studio.slug || studio.id}`;

  return (
    <Link to={link} className="studio-card">
      {studio.primaryImageUrl ? (
        <img className="studio-card-image" src={studio.primaryImageUrl} alt={studio.name} loading="lazy" />
      ) : (
        <div className="studio-card-image-empty">No photo yet</div>
      )}

      <div className="studio-card-body">
        <h3 className="studio-card-title">{studio.name}</h3>
        <p className="text-muted">{formatLocation(studio.city, studio.state)}</p>
        {studio.capacity && <p className="text-muted">Up to {studio.capacity} people</p>}
        <p className="studio-card-price">
          {studio.hourlyPrice === null ? 'Price on request' : `${formatPrice(studio.hourlyPrice)} / hour`}
        </p>

        <div className="studio-card-meta">
          {studio.categories.map((category) => (
            <span key={category} className="badge badge-brand">
              {category}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
