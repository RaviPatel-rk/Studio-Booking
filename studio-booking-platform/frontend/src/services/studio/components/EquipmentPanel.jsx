import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import { formatFieldErrors } from '@/shared/api/apiError';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { ownerScheduleApi } from '../api/ownerScheduleApi';

/** Owner tool: the equipment a studio offers (shown on the public page). Saving replaces the whole list. */
export default function EquipmentPanel({ studioId }) {
  const { data, loading, error } = useFetch(() => ownerScheduleApi.getEquipment(studioId), [studioId]);

  return (
    <div className="card">
      <h3 className="card-title">Equipment</h3>
      <DataState loading={loading} error={error}>
        {data && <EquipmentForm studioId={studioId} initial={data} />}
      </DataState>
    </div>
  );
}

function EquipmentForm({ studioId, initial }) {
  const [items, setItems] = useState(initial.map((item) => ({ name: item.name, description: item.description || '' })));
  const [saved, setSaved] = useState(false);

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    setSaved(false);
    const cleaned = items
      .map((item) => ({ name: item.name.trim(), description: item.description.trim() || null }))
      .filter((item) => item.name);
    const result = await ownerScheduleApi.saveEquipment(studioId, cleaned);
    setItems(result.map((item) => ({ name: item.name, description: item.description || '' })));
    setSaved(true);
  });

  function change(index, field, value) {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Alert type="error" message={error || formatFieldErrors(fieldErrors)} />
      <Alert type="success" message={saved ? 'Equipment saved.' : ''} />

      {items.length === 0 && <p className="text-muted">No equipment listed yet.</p>}
      {items.map((item, index) => (
        <div className="row equipment-row" key={index}>
          <input
            className="input"
            placeholder="Name, for example Softbox lights"
            maxLength={100}
            value={item.name}
            onChange={(event) => change(index, 'name', event.target.value)}
          />
          <input
            className="input"
            placeholder="Note (optional)"
            maxLength={255}
            value={item.description}
            onChange={(event) => change(index, 'description', event.target.value)}
          />
          <Button type="button" variant="ghost" size="sm" onClick={() => setItems(items.filter((_, i) => i !== index))}>
            Remove
          </Button>
        </div>
      ))}

      <div className="row mt-4">
        <Button type="button" variant="outline" onClick={() => setItems([...items, { name: '', description: '' }])}>
          Add equipment
        </Button>
        <Button type="submit" disabled={submitting}>
          Save equipment
        </Button>
      </div>
    </form>
  );
}
