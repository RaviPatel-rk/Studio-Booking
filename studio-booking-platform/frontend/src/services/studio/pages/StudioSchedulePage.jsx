import { useParams } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import LinkButton from '@/shared/components/LinkButton';
import PageHeader from '@/shared/components/PageHeader';
import { useFetch } from '@/shared/hooks/useFetch';
import { ownerStudioApi } from '../api/ownerStudioApi';
import AvailabilityRulesPanel from '../components/AvailabilityRulesPanel';
import BlockedSlotsPanel from '../components/BlockedSlotsPanel';
import BookingSettingsPanel from '../components/BookingSettingsPanel';
import EquipmentPanel from '../components/EquipmentPanel';
import PricingPanel from '../components/PricingPanel';

/**
 * Route: /owner/studios/:id/schedule - prices, opening hours, blocked periods and booking settings
 * of one studio. Each panel loads and saves on its own.
 */
export default function StudioSchedulePage() {
  const { id } = useParams();
  const { data: studio, loading, error } = useFetch(() => ownerStudioApi.get(id), [id]);

  return (
    <DataState loading={loading} error={error}>
      {studio && (
        <>
          <PageHeader title={`Schedule and prices: ${studio.name}`} subtitle="Guests see these prices and can pick free slots.">
            <LinkButton to={`/owner/studios/${studio.id}/edit`} variant="outline">
              Back to studio details
            </LinkButton>
          </PageHeader>

          <PricingPanel studioId={studio.id} />
          <div className="mt-5">
            <BookingSettingsPanel studioId={studio.id} />
          </div>
          <div className="mt-5">
            <AvailabilityRulesPanel studioId={studio.id} />
          </div>
          <div className="mt-5">
            <EquipmentPanel studioId={studio.id} />
          </div>
          <div className="mt-5">
            <BlockedSlotsPanel studioId={studio.id} timezone={studio.timezone} />
          </div>
        </>
      )}
    </DataState>
  );
}
