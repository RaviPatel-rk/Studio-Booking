import { useState } from 'react';
import { useParams } from 'react-router-dom';
import Alert from '@/shared/components/Alert';
import DataState from '@/shared/components/DataState';
import LinkButton from '@/shared/components/LinkButton';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { ownerStudioApi } from '../api/ownerStudioApi';
import ImageManager from '../components/ImageManager';
import StudioForm from '../components/StudioForm';
import { useCatalog } from '../hooks/useCatalog';

/** Route: /owner/studios/:id/edit - change the details and manage photos of one studio. */
export default function EditStudioPage() {
  const { id } = useParams();
  const catalog = useCatalog();
  const { data: loadedStudio, loading, error } = useFetch(() => ownerStudioApi.get(id), [id]);

  // After a save or a photo change the server returns the fresh studio, which replaces the loaded one.
  const [updatedStudio, setUpdatedStudio] = useState(null);
  const [saved, setSaved] = useState(false);
  const studio = updatedStudio ?? loadedStudio;

  async function saveStudio(request) {
    setSaved(false);
    setUpdatedStudio(await ownerStudioApi.update(id, request));
    setSaved(true);
  }

  return (
    <DataState loading={loading || catalog.loading} error={error || catalog.error}>
      {studio && (
        <>
          <PageHeader title={`Edit ${studio.name}`}>
            <StatusBadge value={studio.status} />
            <StatusBadge value={studio.approvalStatus} />
          </PageHeader>
          <Alert type="success" message={saved ? 'Studio saved.' : ''} />

          {/* The key makes the form start again if a different studio is loaded. */}
          <StudioForm
            key={studio.id}
            studio={studio}
            categories={catalog.categories}
            amenities={catalog.amenities}
            submitLabel="Save changes"
            onSubmit={saveStudio}
          />

          <div className="mt-5">
            <ImageManager studio={studio} onChanged={setUpdatedStudio} />
          </div>

          <div className="mt-5">
            <LinkButton to={`/owner/studios/${studio.id}/schedule`} variant="outline">
              Set prices, opening hours and blocked periods
            </LinkButton>
          </div>
        </>
      )}
    </DataState>
  );
}
