import { useState } from 'react';

/** Large photo with thumbnail row underneath. `images` is the list from the backend. */
export default function ImageGallery({ images, alt }) {
  const primaryIndex = images && images.length ? images.findIndex((img) => img.primary) : -1;
  const initialIndex = primaryIndex >= 0 ? primaryIndex : 0;
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);

  if (!images || images.length === 0) {
    return <div className="studio-card-image-empty gallery-main">No photos yet</div>;
  }

  const selected = images[selectedIndex] || images[0];

  return (
    <div>
      <img className="gallery-main" src={selected.imageUrl} alt={alt} />
      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((image, index) => (
            <img
              key={image.id || index}
              src={image.imageUrl}
              alt={`${alt} ${index + 1}`}
              className={index === selectedIndex ? 'gallery-thumb active' : 'gallery-thumb'}
              onClick={() => setSelectedIndex(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
