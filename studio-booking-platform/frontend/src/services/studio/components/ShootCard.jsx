import { useState } from 'react';
import { Link } from 'react-router-dom';

/** Line icons for the categories that have no photograph yet. */
const ICONS = {
  product: (
    <>
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="m4 7 8 4 8-4M12 11v10" />
    </>
  ),
  wedding: (
    <>
      <circle cx="9" cy="14" r="5" />
      <circle cx="15" cy="14" r="5" />
      <path d="m9 4 3 3 3-3" />
    </>
  ),
  reels: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2.5" />
      <path d="m11 9 4 2.5-4 2.5V9Z" />
    </>
  ),
};

/**
 * One shoot-type card. Uses the photograph when there is one; when the file is
 * missing it keeps the textured panel and shows a line icon, so the card still
 * reads as designed rather than broken.
 */
export default function ShootCard({ type }) {
  const [hasPhoto, setHasPhoto] = useState(Boolean(type.image));
  const icon = ICONS[type.icon];

  return (
    <Link to={`/studios?shoot=${type.value}`} className="shoot-card">
      {/* `hasPhoto &&` matters: without it the failed <img> stayed in the DOM
          with a src that never decodes, so the browser could draw its own
          broken-image indicator on top of the designed fallback. Dropping the
          element leaves only the textured panel and the icon. */}
      {type.image && hasPhoto && (
        <img src={type.image} alt="" loading="lazy" onError={() => setHasPhoto(false)} />
      )}

      {!hasPhoto && icon && (
        <svg className="shoot-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {icon}
        </svg>
      )}

      <div className="shoot-card-body">
        <div className="shoot-card-name">{type.label}</div>
        <div className="shoot-card-sub">{type.blurb}</div>
      </div>
    </Link>
  );
}
