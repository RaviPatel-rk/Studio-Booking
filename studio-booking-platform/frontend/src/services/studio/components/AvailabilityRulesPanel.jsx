import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatFieldErrors } from '@/shared/api/apiError';
import { DAY_NAMES, formatTime } from '@/shared/utils/format';
import { ownerScheduleApi } from '../api/ownerScheduleApi';

const DEFAULT_WINDOW = { startTime: '09:00', endTime: '18:00' };

/**
 * Owner tool: the weekly opening hours of one studio, on the studio's own clock.
 * A day can have several windows (for example 09:00-13:00 and 15:00-20:00); no window means closed.
 * Saving replaces the whole week.
 */
export default function AvailabilityRulesPanel({ studioId }) {
  const { data, loading, error } = useFetch(() => ownerScheduleApi.getRules(studioId), [studioId]);

  return (
    <div className="card">
      <h3 className="card-title">Opening hours</h3>
      <DataState loading={loading} error={error}>
        {data && <RulesForm studioId={studioId} initialRules={data} />}
      </DataState>
    </div>
  );
}

/** The backend sends "09:00:00"; a time input wants "09:00". */
function toRows(rules) {
  return rules.map((rule) => ({
    dayOfWeek: rule.dayOfWeek,
    startTime: formatTime(rule.startTime),
    endTime: formatTime(rule.endTime),
  }));
}

function RulesForm({ studioId, initialRules }) {
  const [rows, setRows] = useState(() => toRows(initialRules));
  const [saved, setSaved] = useState(false);

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    setSaved(false);
    const savedRules = await ownerScheduleApi.saveRules(studioId, rows);
    setRows(toRows(savedRules));
    setSaved(true);
  });

  function changeRow(row, field, value) {
    setRows((previous) => previous.map((candidate) => (candidate === row ? { ...candidate, [field]: value } : candidate)));
  }

  function addWindow(dayOfWeek) {
    setRows((previous) => [...previous, { dayOfWeek, ...DEFAULT_WINDOW }]);
  }

  function removeWindow(row) {
    setRows((previous) => previous.filter((candidate) => candidate !== row));
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <form onSubmit={handleSubmit}>
      <Alert type="error" message={error || formatFieldErrors(fieldErrors)} />
      <Alert type="success" message={saved ? 'Opening hours saved.' : ''} />

      {DAY_NAMES.map((dayName, index) => {
        const dayOfWeek = index + 1;
        const dayRows = rows.filter((row) => row.dayOfWeek === dayOfWeek);
        return (
          <div key={dayName}>
            <p className="schedule-day">{dayName}</p>
            {dayRows.length === 0 && <p className="text-muted">Closed</p>}
            {dayRows.map((row, position) => (
              <div key={position} className="schedule-row">
                <FormField
                  label="Opens"
                  name={`opens-${dayOfWeek}-${position}`}
                  type="time"
                  value={row.startTime}
                  onChange={(event) => changeRow(row, 'startTime', event.target.value)}
                  required
                />
                <FormField
                  label="Closes"
                  name={`closes-${dayOfWeek}-${position}`}
                  type="time"
                  value={row.endTime}
                  onChange={(event) => changeRow(row, 'endTime', event.target.value)}
                  required
                />
                <Button size="sm" variant="ghost" onClick={() => removeWindow(row)}>
                  Remove
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => addWindow(dayOfWeek)}>
              Add hours
            </Button>
          </div>
        );
      })}

      <div className="mt-5">
        <Button type="submit" disabled={submitting}>
          Save opening hours
        </Button>
      </div>
    </form>
  );
}
