import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import { useFetch } from '@/shared/hooks/useFetch';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { ownerScheduleApi } from '../api/ownerScheduleApi';

/**
 * Owner tool: how bookings are cut for one studio.
 * - slot interval: bookings can start every this many minutes
 * - shortest booking: must be a multiple of the slot interval
 * - buffer: gap kept around other bookings (used once the booking service exists)
 */
export default function BookingSettingsPanel({ studioId }) {
  const { data, loading, error } = useFetch(() => ownerScheduleApi.getSettings(studioId), [studioId]);

  return (
    <div className="card">
      <h3 className="card-title">Booking settings</h3>
      <DataState loading={loading} error={error}>
        {data && <SettingsForm studioId={studioId} initial={data} />}
      </DataState>
    </div>
  );
}

function SettingsForm({ studioId, initial }) {
  const { values, handleChange } = useFormValues({
    slotIntervalMinutes: initial.slotIntervalMinutes,
    minDurationMinutes: initial.minDurationMinutes,
    bufferMinutes: initial.bufferMinutes,
  });
  const [saved, setSaved] = useState(false);

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    setSaved(false);
    await ownerScheduleApi.updateSettings(studioId, {
      slotIntervalMinutes: Number(values.slotIntervalMinutes),
      minDurationMinutes: Number(values.minDurationMinutes),
      bufferMinutes: Number(values.bufferMinutes),
    });
    setSaved(true);
  });

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <form onSubmit={handleSubmit}>
      <Alert type="error" message={error} />
      <Alert type="success" message={saved ? 'Booking settings saved.' : ''} />
      <FormField
        label="Slot interval (minutes)"
        name="slotIntervalMinutes"
        type="number"
        min={15}
        max={240}
        value={values.slotIntervalMinutes}
        onChange={handleChange}
        error={fieldErrors.slotIntervalMinutes}
        hint="Bookings can start every this many minutes, for example 60 means 09:00, 10:00, 11:00."
      />
      <FormField
        label="Shortest booking (minutes)"
        name="minDurationMinutes"
        type="number"
        min={15}
        max={1440}
        value={values.minDurationMinutes}
        onChange={handleChange}
        error={fieldErrors.minDurationMinutes}
        hint="Must be a multiple of the slot interval."
      />
      <FormField
        label="Buffer between bookings (minutes)"
        name="bufferMinutes"
        type="number"
        min={0}
        max={240}
        value={values.bufferMinutes}
        onChange={handleChange}
        error={fieldErrors.bufferMinutes}
        hint="Time kept free around other bookings, for example for cleaning. Applied once bookings exist."
      />
      <Button type="submit" disabled={submitting}>
        Save settings
      </Button>
    </form>
  );
}
