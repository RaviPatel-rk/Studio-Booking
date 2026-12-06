import { useEffect, useState } from 'react';

/**
 * Photo mosaic: one large shot plus up to four smaller ones, the layout this
 * category has settled on. Clicking any photo opens a full-screen viewer.
 * `images` is the list from the backend; the primary one leads.
 */
export default function ImageGallery({ images, alt }) {
  const [viewerIndex, setViewerIndex] = useState(null);

  // Boolean() first: a missing `primary` would otherwise make this NaN and scramble the order.
  const ordered = (images || []).slice().sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));

  useEffect(() => {
    if (viewerIndex === null) return undefined;
    function onKey(event) {
      if (event.key === 'Escape') setViewerIndex(null);
      if (event.key === 'ArrowRight') setViewerIndex((index) => (index + 1) % ordered.length);
      if (event.key === 'ArrowLeft') setViewerIndex((index) => (index - 1 + ordered.length) % ordered.length);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [viewerIndex, ordered.length]);

  if (ordered.length === 0) {
    return <div className="gallery-empty">Photos coming soon</div>;
  }

  const shown = ordered.slice(0, 5);

  return (
    <>
      <div className={shown.length === 1 ? 'gallery-single' : 'gallery'} data-count={shown.length}>
        {shown.map((image, index) => (
          <button
            key={image.id || index}
            type="button"
            className="gallery-cell"
            onClick={() => setViewerIndex(index)}
            aria-label={`Open photo ${index + 1} of ${ordered.length}`}
          >
            <img className="gallery-item" src={image.imageUrl} alt={`${alt}, photo ${index + 1}`} loading={index === 0 ? 'eager' : 'lazy'} />
          </button>
        ))}

        {ordered.length > 5 && (
          <button type="button" className="gallery-more" onClick={() => setViewerIndex(0)}>
            View all {ordered.length} photos
          </button>
        )}
      </div>

      {viewerIndex !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setViewerIndex(null)}>
          <button type="button" className="lightbox-close" aria-label="Close">
            ✕
          </button>
          <img
            className="lightbox-image"
            src={ordered[viewerIndex].imageUrl}
            alt={`${alt}, photo ${viewerIndex + 1}`}
            onClick={(event) => event.stopPropagation()}
          />
          <div className="lightbox-bar" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setViewerIndex((index) => (index - 1 + ordered.length) % ordered.length)}
            >
              ← Previous
            </button>
            <span>
              {viewerIndex + 1} of {ordered.length}
            </span>
            <button type="button" className="btn btn-sm" onClick={() => setViewerIndex((index) => (index + 1) % ordered.length)}>
              Next →
            </button>
          </div>
        </div>
      )}
    </>
  );
}
