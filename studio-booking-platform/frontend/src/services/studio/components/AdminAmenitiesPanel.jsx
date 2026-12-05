import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import { useFetch } from '@/shared/hooks/useFetch';
import { publicStudioApi } from '../api/publicStudioApi';
import { adminCatalogApi } from '../api/adminStudioApi';

/** Create, rename and delete amenities. The server refuses to delete one that a studio still uses. */
export default function AdminAmenitiesPanel() {
  const { data: amenities, loading, error, reload } = useFetch(() => publicStudioApi.listAmenities(), []);
  const [name, setName] = useState('');
  const [actionError, setActionError] = useState('');

  async function perform(action) {
    setActionError('');
    try {
      await action();
      reload();
      return true;
    } catch (caught) {
      setActionError(getErrorMessage(caught));
      return false;
    }
  }

  async function addAmenity(event) {
    event.preventDefault();
    if (await perform(() => adminCatalogApi.createAmenity(name))) setName('');
  }

  function rename(amenity) {
    const newName = window.prompt('New amenity name', amenity.name);
    if (newName && newName.trim() !== amenity.name) {
      perform(() => adminCatalogApi.updateAmenity(amenity.id, newName.trim()));
    }
  }

  function remove(amenity) {
    if (window.confirm(`Delete "${amenity.name}"?`)) {
      perform(() => adminCatalogApi.deleteAmenity(amenity.id));
    }
  }

  return (
    <div className="card">
      <h3 className="card-title">Amenities</h3>
      <Alert type="error" message={actionError} />

      <form className="catalog-form" onSubmit={addAmenity}>
        <FormField label="Name" name="amenityName" value={name} onChange={(event) => setName(event.target.value)} required />
        <Button type="submit">Add amenity</Button>
      </form>

      <DataState loading={loading} error={error}>
        {amenities?.map((amenity) => (
          <div key={amenity.id} className="catalog-row">
            <strong>{amenity.name}</strong>
            <div className="table-actions">
              <Button size="sm" variant="outline" onClick={() => rename(amenity)}>
                Rename
              </Button>
              <Button size="sm" variant="danger" onClick={() => remove(amenity)}>
                Delete
              </Button>
            </div>
          </div>
        ))}
      </DataState>
    </div>
  );
}
