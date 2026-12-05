import { useParams } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import { useFetch } from '@/shared/hooks/useFetch';
import { DAY_NAMES, formatLocation, formatPrice, formatTime } from '@/shared/utils/format';
import { publicStudioApi } from '../api/publicStudioApi';
import AvailabilityPicker from '../components/AvailabilityPicker';
import ImageGallery from '../components/ImageGallery';

/**
 * Route: /studios/:idOrSlug - public studio details with price and free slots.
 * Rating and reviews and the "Book now" button are placeholders for later sprints.
 */
export default function StudioDetailPage() {
  const { idOrSlug } = useParams();
  const { data: studio, loading, error } = useFetch(() => publicStudioApi.getStudio(idOrSlug), [idOrSlug]);

  return (
    <DataState loading={loading} error={error}>
      {studio && (
        <>
          <h1>{studio.name}</h1>
          <p className="text-muted">{formatLocation(studio.addressLine1, studio.city, studio.state, studio.postalCode)}</p>

          <div className="detail-layout">
            <div>
              <ImageGallery images={studio.images} alt={studio.name} />

              <div className="card mt-5">
                <h3 className="card-title">About this studio</h3>
                <p>{studio.description || 'The owner has not added a description yet.'}</p>
              </div>

              {studio.amenities.length > 0 && (
                <div className="card">
                  <h3 className="card-title">Amenities</h3>
                  <ul className="detail-list">
                    {studio.amenities.map((amenity) => (
                      <li key={amenity.id}>{amenity.name}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="card">
                <h3 className="card-title">Cancellation policy</h3>
                <p>{studio.cancellationPolicy || 'No policy has been written for this studio.'}</p>
              </div>

              <div className="coming-soon mt-5">
                <h3>Reviews</h3>
                <p>Ratings and reviews will appear here once reviews are built.</p>
              </div>
            </div>

            <aside>
              <div className="card">
                <dl className="detail-facts">
                  <dt>Price per hour</dt>
                  <dd>{studio.hourlyPrice === null ? 'Not set yet' : formatPrice(studio.hourlyPrice)}</dd>
                  {studio.priceBands.map((band) => (
                    <PriceBandRow key={`${band.dayOfWeek}-${band.startTime}`} band={band} />
                  ))}
                  <dt>Categories</dt>
                  <dd>{studio.categories.map((category) => category.name).join(', ')}</dd>
                  {studio.capacity && (
                    <>
                      <dt>Capacity</dt>
                      <dd>{studio.capacity} people</dd>
                    </>
                  )}
                  {studio.areaSqft && (
                    <>
                      <dt>Area</dt>
                      <dd>{studio.areaSqft} sq ft</dd>
                    </>
                  )}
                  <dt>Timezone</dt>
                  <dd>{studio.timezone}</dd>
                </dl>

              </div>

              <div className="mt-5">
                <AvailabilityPicker studio={studio} />
              </div>
            </aside>
          </div>
        </>
      )}
    </DataState>
  );
}

/** "Mon 18:00-22:00: ₹2,000.00" - a different price for part of the day. */
function PriceBandRow({ band }) {
  const day = band.dayOfWeek ? DAY_NAMES[band.dayOfWeek - 1].slice(0, 3) : 'Every day';
  return (
    <>
      <dt>
        {day} {formatTime(band.startTime)}-{formatTime(band.endTime)}
      </dt>
      <dd>{formatPrice(band.hourlyPrice)} per hour</dd>
    </>
  );
}
