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

const EVERY_DAY = '';
const DAY_OPTIONS = [
  { value: EVERY_DAY, label: 'Every day' },
  ...DAY_NAMES.map((name, index) => ({ value: String(index + 1), label: name })),
];
const NEW_BAND = { dayOfWeek: EVERY_DAY, startTime: '18:00', endTime: '22:00', hourlyPrice: '' };

/**
 * Owner tool: the normal price per hour, plus optional different prices for part of the day
 * (for example evenings or weekends). A booking that crosses into a band pays each part at its own price.
 * Prices are in rupees. Saving replaces the whole price list.
 */
export default function PricingPanel({ studioId }) {
  const { data, loading, error } = useFetch(() => ownerScheduleApi.getPricing(studioId), [studioId]);

  return (
    <div className="card">
      <h3 className="card-title">Pricing</h3>
      <DataState loading={loading} error={error}>
        {data && <PricingForm studioId={studioId} initial={data} />}
      </DataState>
    </div>
  );
}

function toForm(pricing) {
  return {
    defaultHourlyPrice: pricing.defaultHourlyPrice ?? '',
    bands: pricing.bands.map((band) => ({
      dayOfWeek: band.dayOfWeek ? String(band.dayOfWeek) : EVERY_DAY,
      startTime: formatTime(band.startTime),
      endTime: formatTime(band.endTime),
      hourlyPrice: band.hourlyPrice,
    })),
  };
}

function PricingForm({ studioId, initial }) {
  const [form, setForm] = useState(() => toForm(initial));
  const [saved, setSaved] = useState(false);

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    setSaved(false);
    const savedPricing = await ownerScheduleApi.savePricing(studioId, {
      defaultHourlyPrice: Number(form.defaultHourlyPrice),
      bands: form.bands.map((band) => ({
        dayOfWeek: band.dayOfWeek === EVERY_DAY ? null : Number(band.dayOfWeek),
        startTime: band.startTime,
        endTime: band.endTime,
        hourlyPrice: Number(band.hourlyPrice),
      })),
    });
    setForm(toForm(savedPricing));
    setSaved(true);
  });

  function changeBand(band, field, value) {
    setForm((previous) => ({
      ...previous,
      bands: previous.bands.map((candidate) => (candidate === band ? { ...candidate, [field]: value } : candidate)),
    }));
  }

  function addBand() {
    setForm((previous) => ({ ...previous, bands: [...previous.bands, { ...NEW_BAND }] }));
  }

  function removeBand(band) {
    setForm((previous) => ({ ...previous, bands: previous.bands.filter((candidate) => candidate !== band) }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <form onSubmit={handleSubmit}>
      <Alert type="error" message={error || formatFieldErrors(fieldErrors)} />
      <Alert type="success" message={saved ? 'Prices saved.' : ''} />

      <FormField
        label="Normal price per hour (₹)"
        name="defaultHourlyPrice"
        type="number"
        min={1}
        step="0.01"
        value={form.defaultHourlyPrice}
        onChange={(event) => setForm((previous) => ({ ...previous, defaultHourlyPrice: event.target.value }))}
        hint="Guests see this price. Without it the studio shows 'Price on request' and has no priced slots."
        required
      />

      <p className="schedule-day">Different price for part of the day (optional)</p>
      {form.bands.map((band, position) => (
        <div key={position} className="schedule-row">
          <FormField
            label="Day"
            name={`band-day-${position}`}
            value={band.dayOfWeek}
            onChange={(event) => changeBand(band, 'dayOfWeek', event.target.value)}
            options={DAY_OPTIONS}
          />
          <FormField
            label="From"
            name={`band-from-${position}`}
            type="time"
            value={band.startTime}
            onChange={(event) => changeBand(band, 'startTime', event.target.value)}
            required
          />
          <FormField
            label="Until"
            name={`band-until-${position}`}
            type="time"
            value={band.endTime}
            onChange={(event) => changeBand(band, 'endTime', event.target.value)}
            required
          />
          <FormField
            label="Price per hour (₹)"
            name={`band-price-${position}`}
            type="number"
            min={1}
            step="0.01"
            value={band.hourlyPrice}
            onChange={(event) => changeBand(band, 'hourlyPrice', event.target.value)}
            required
          />
          <Button size="sm" variant="ghost" onClick={() => removeBand(band)}>
            Remove
          </Button>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={addBand}>
        Add a price band
      </Button>

      <div className="mt-5">
        <Button type="submit" disabled={submitting}>
          Save prices
        </Button>
      </div>
    </form>
  );
}
