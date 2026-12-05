import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import { useFetch } from '@/shared/hooks/useFetch';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatDateTime } from '@/shared/utils/format';
import { ownerScheduleApi } from '../api/ownerScheduleApi';

const EMPTY_BLOCK = { startTime: '', endTime: '', reason: '' };

/**
 * Owner tool: close a studio for a period (holiday, maintenance, private use). Nothing can be booked inside it.
 * The date and time pickers are on the studio's own clock, and the list shows the same clock.
 */
export default function BlockedSlotsPanel({ studioId, timezone }) {
  const { data, loading, error, reload } = useFetch(() => ownerScheduleApi.listBlocked(studioId), [studioId]);
  const { values, setValues, handleChange } = useFormValues(EMPTY_BLOCK);
  const [removeError, setRemoveError] = useState('');

  const { submit, submitting, error: addError, fieldErrors } = useSubmit(async () => {
    // A datetime-local input gives "2026-12-05T10:00"; the backend wants seconds as well.
    await ownerScheduleApi.addBlocked(studioId, {
      startTime: `${values.startTime}:00`,
      endTime: `${values.endTime}:00`,
      reason: values.reason,
    });
    setValues(EMPTY_BLOCK);
    reload();
  });

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  async function remove(blockedSlot) {
    setRemoveError('');
    try {
      await ownerScheduleApi.removeBlocked(blockedSlot.id);
      reload();
    } catch (caught) {
      setRemoveError(getErrorMessage(caught));
    }
  }

  return (
    <div className="card">
      <h3 className="card-title">Blocked periods</h3>
      <p className="text-muted">Times are on the studio's clock ({timezone}).</p>

      <form onSubmit={handleSubmit}>
        <Alert type="error" message={addError} />
        <div className="schedule-row">
          <FormField
            label="From"
            name="startTime"
            type="datetime-local"
            value={values.startTime}
            onChange={handleChange}
            error={fieldErrors.startTime}
            required
          />
          <FormField
            label="Until"
            name="endTime"
            type="datetime-local"
            value={values.endTime}
            onChange={handleChange}
            error={fieldErrors.endTime}
            required
          />
          <FormField label="Reason (optional)" name="reason" value={values.reason} onChange={handleChange} maxLength={500} />
          <Button type="submit" disabled={submitting}>
            Block
          </Button>
        </div>
      </form>

      <Alert type="error" message={removeError} />
      <DataState loading={loading} error={error}>
        {data?.length === 0 ? (
          <p className="text-muted">No upcoming blocked periods.</p>
        ) : (
          data?.map((blockedSlot) => (
            <div key={blockedSlot.id} className="catalog-row">
              <div>
                <strong>
                  {formatDateTime(blockedSlot.startTime, timezone)} to {formatDateTime(blockedSlot.endTime, timezone)}
                </strong>
                {blockedSlot.reason && <div className="text-muted">{blockedSlot.reason}</div>}
              </div>
              <Button size="sm" variant="ghost" onClick={() => remove(blockedSlot)}>
                Unblock
              </Button>
            </div>
          ))
        )}
      </DataState>
    </div>
  );
}
