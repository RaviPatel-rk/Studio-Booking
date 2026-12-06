import { Link, useParams } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSeo } from '@/shared/hooks/useSeo';
import { DAY_NAMES, formatLocation, formatPrice, formatTime } from '@/shared/utils/format';
import { publicStudioApi } from '../api/publicStudioApi';
import AddOnsCatalog from '../components/AddOnsCatalog';
import AvailabilityPicker from '../components/AvailabilityPicker';
import ImageGallery from '../components/ImageGallery';
import StudioRating, { TopRatedBadge } from '../components/StudioRating';

/**
 * Route: /studios/:idOrSlug - public studio details.
 * Reviews and ratings are placeholders until that service exists.
 */
export default function StudioDetailPage() {
  const { idOrSlug } = useParams();
  const { data: studio, loading, error } = useFetch(() => publicStudioApi.getStudio(idOrSlug), [idOrSlug]);

  const primaryImage = studio?.images?.find((image) => image.primary)?.imageUrl || studio?.images?.[0]?.imageUrl;

  useSeo({
    title: studio ? `${studio.name}, ${studio.city}` : 'Space',
    description: studio
      ? `${studio.name} in ${formatLocation(studio.city, studio.state)}. ${
          studio.hourlyPrice !== null ? `From ${formatPrice(studio.hourlyPrice)} per hour. ` : ''
        }${(studio.description || '').slice(0, 120)}`.trim()
      : undefined,
    image: primaryImage,
    jsonLd: studio
      ? {
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: studio.name,
          description: studio.description || undefined,
          image: primaryImage ? [primaryImage] : undefined,
          address: {
            '@type': 'PostalAddress',
            streetAddress: studio.addressLine1 || undefined,
            addressLocality: studio.city || undefined,
            addressRegion: studio.state || undefined,
            postalCode: studio.postalCode || undefined,
            addressCountry: 'IN',
          },
          priceRange: studio.hourlyPrice !== null ? `From ₹${studio.hourlyPrice} per hour` : undefined,
          maximumAttendeeCapacity: studio.capacity || undefined,
        }
      : undefined,
  });

  return (
    <DataState loading={loading} error={error}>
      {studio && (
        <>
          <div className="detail-head">
            <nav className="text-muted" style={{ fontSize: '0.85rem', marginBottom: 'var(--space-3)' }}>
              <Link to="/studios">Spaces</Link>
              {studio.city && (
                <>
                  {' / '}
                  <Link to={`/studios?cities=${encodeURIComponent(studio.city)}`}>{studio.city}</Link>
                </>
              )}
              {' / '}
              <span>{studio.name}</span>
            </nav>

            <h1 className="detail-title">{studio.name}</h1>
            <p className="detail-where">
              <span>
                📍 {formatLocation(studio.addressLine1, studio.city, studio.state, studio.postalCode)}
              </span>
              {studio.capacity && <span>· Up to {studio.capacity} people</span>}
              {studio.areaSqft && <span>· {studio.areaSqft} sq ft</span>}
            </p>

            <div className="chip-row mt-4">
              {studio.categories.map((category) => (
                <span key={category.name} className="badge badge-brand">
                  {category.name}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <ImageGallery images={studio.images} alt={studio.name} />
          </div>

          <div className="detail-layout mt-6">
            <div>
              <section className="card">
                <h2 className="card-title">About this space</h2>
                <p style={{ marginBottom: 0 }}>
                  {studio.description || 'The owner has not added a description yet.'}
                </p>
              </section>

              <section className="card">
                <h2 className="card-title">The essentials</h2>
                <div className="spec-grid">
                  {studio.capacity && (
                    <div className="spec">
                      <span className="spec-label">Capacity</span>
                      <span className="spec-value">{studio.capacity}</span>
                    </div>
                  )}
                  {studio.areaSqft && (
                    <div className="spec">
                      <span className="spec-label">Floor area</span>
                      <span className="spec-value">{studio.areaSqft} sq ft</span>
                    </div>
                  )}
                  <div className="spec">
                    <span className="spec-label">Minimum</span>
                    <span className="spec-value">{studio.booking.minDurationMinutes / 60} hr</span>
                  </div>
                  <div className="spec">
                    <span className="spec-label">Slots start every</span>
                    <span className="spec-value">{studio.booking.slotIntervalMinutes} min</span>
                  </div>
                </div>
              </section>

              {studio.amenities.length > 0 && (
                <section className="card">
                  <h2 className="card-title">What is on site</h2>
                  <ul className="detail-list">
                    {studio.amenities.map((amenity) => (
                      <li key={amenity.id}>{amenity.name}</li>
                    ))}
                  </ul>
                </section>
              )}

              {studio.priceBands.length > 0 && (
                <section className="card">
                  <h2 className="card-title">Rates through the day</h2>
                  <dl className="detail-facts">
                    <dt>Standard</dt>
                    <dd>{studio.hourlyPrice === null ? 'On request' : `${formatPrice(studio.hourlyPrice)} / hr`}</dd>
                    {studio.priceBands.map((band) => (
                      <PriceBandRow key={`${band.dayOfWeek}-${band.startTime}`} band={band} />
                    ))}
                  </dl>
                  <p className="field-hint mt-4">
                    A booking that crosses a band is charged minute by minute, each part at its own rate.
                  </p>
                </section>
              )}

              <section className="card">
                <AddOnsCatalog studioId={studio.id} title="Add extras to your shoot" />
              </section>

              <section className="card">
                <h2 className="card-title">Cancellation</h2>
                <p style={{ marginBottom: 0 }}>
                  {studio.cancellationPolicy || 'The owner has not written a cancellation policy for this space yet.'}
                </p>
              </section>

              <section className="card mt-5">
                <div className="reviews-head">
                  <h2 className="card-title" style={{ marginBottom: 0 }}>Reviews</h2>
                  <TopRatedBadge studio={studio} />
                </div>
                <StudioRating studio={studio} variant="full" />
                <p className="reviews-note">
                  Individual written reviews from past shoots will appear here once the reviews service is built.
                </p>
              </section>
            </div>

            <aside className="booking-rail">
              <AvailabilityPicker studio={studio} />
            </aside>
          </div>
        </>
      )}
    </DataState>
  );
}

/** "Mon 18:00-22:00, Rs 2,000.00 / hr": a different rate for part of the day. */
function PriceBandRow({ band }) {
  const day = band.dayOfWeek ? DAY_NAMES[band.dayOfWeek - 1].slice(0, 3) : 'Every day';
  return (
    <>
      <dt>
        {day} {formatTime(band.startTime)} to {formatTime(band.endTime)}
      </dt>
      <dd>{formatPrice(band.hourlyPrice)} / hr</dd>
    </>
  );
}
