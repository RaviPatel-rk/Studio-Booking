import { useNavigate } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import { ownerStudioApi } from '../api/ownerStudioApi';
import StudioForm from '../components/StudioForm';
import { useCatalog } from '../hooks/useCatalog';

/** Route: /owner/studios/create. After saving, photos are uploaded and the owner continues on the edit page. */
export default function CreateStudioPage() {
  const navigate = useNavigate();
  const { categories, amenities, loading, error } = useCatalog();

  async function createStudio({ imageFiles, imageUrls, ...request }) {
    const studio = await ownerStudioApi.create(request);

    // Upload selected image files as BLOBs in the database
    if (imageFiles && imageFiles.length > 0) {
      await ownerStudioApi.uploadImages(studio.id, imageFiles, true);
    }

    // Add any provided image links
    if (imageUrls && imageUrls.length > 0) {
      for (let i = 0; i < imageUrls.length; i++) {
        const isPrimary = (!imageFiles || imageFiles.length === 0) && i === 0;
        await ownerStudioApi.addImage(studio.id, {
          imageUrl: imageUrls[i],
          primary: isPrimary,
        });
      }
    }

    navigate(`/owner/studios/${studio.id}/edit`, { replace: true });
  }

  return (
    <>
      <PageHeader title="Add a studio" subtitle="Fill in details and add studio photos (upload files or image links)." />
      <DataState loading={loading} error={error}>
        <StudioForm categories={categories} amenities={amenities} submitLabel="Create studio" onSubmit={createStudio} />
      </DataState>
    </>
  );
}
