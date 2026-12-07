import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { ENQUIRY_TYPE, LIVE_LOCATION_TYPES, PRICE_UNIT_LABELS } from '@/shared/constants';
import { formatPrice } from '@/shared/utils/format';
import { useAuth } from '@/services/auth/context/AuthContext';
import { enquiryApi } from '../api/enquiryApi';

/**
 * The one form behind every custom request: a live location we source, or add-ons someone wants on their own or
 * with a studio. The parent decides the `type` and, for an add-on enquiry, passes the chosen `addOns` and an
 * optional `studioId` to combine with. Everything the server needs is here; it attaches the user id itself.
 */
export default function EnquiryForm({ type, addOns = [], studioId = null, compact = false, onSubmitted }) {
  const { user } = useAuth();
  const isLiveLocation = type === ENQUIRY_TYPE.LIVE_LOCATION;

<<<<<<< HEAD
  const initialValues = () => ({
=======
  const [values, setValues] = useState({
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
    contactName: user?.name || '',
    contactPhone: user?.phone || '',
    contactEmail: user?.email || '',
    city: '',
    locationType: isLiveLocation ? LIVE_LOCATION_TYPES[0] : '',
    startDate: '',
    endDate: '',
    budget: '',
    message: '',
  });
<<<<<<< HEAD

  const [values, setValues] = useState(initialValues);
=======
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  function change(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

<<<<<<< HEAD
  function reset() {
    setValues(initialValues());
    setError('');
    setDone(false);
  }

=======
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!isLiveLocation && addOns.length === 0) {
      setError('Pick at least one add-on first.');
      return;
    }
    setBusy(true);
    try {
      const result = await enquiryApi.submit({
        type,
        contactName: values.contactName.trim(),
        contactPhone: values.contactPhone.trim(),
        contactEmail: values.contactEmail.trim() || undefined,
        city: values.city.trim() || undefined,
        locationType: isLiveLocation ? values.locationType : undefined,
        startDate: values.startDate || undefined,
        endDate: values.endDate || undefined,
        budget: values.budget.trim() || undefined,
        studioId: studioId || undefined,
        message: values.message.trim() || undefined,
        addOnIds: isLiveLocation ? undefined : addOns.map((a) => a.id),
      });
      setDone(true);
      if (onSubmitted) onSubmitted(result);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="enquiry-done">
        <h3>Thanks, we have your request</h3>
        <p className="text-muted">
<<<<<<< HEAD
          Our team will call you on {values.contactPhone} to work out the details.
        </p>
        <Button variant="outline" size="sm" onClick={reset}>
          Send another request
        </Button>
=======
          Our team will call you on {values.contactPhone} to work out the details. You can send another request any
          time.
        </p>
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
      </div>
    );
  }

  return (
    <form className={compact ? 'enquiry-form compact' : 'enquiry-form'} onSubmit={submit}>
      {!isLiveLocation && addOns.length > 0 && (
        <div className="enquiry-chosen">
          <span className="field-label">Your add-ons</span>
          <ul>
            {addOns.map((addOn) => (
              <li key={addOn.id}>
                <span>{addOn.name}</span>
                <span className="text-muted">
                  {addOn.priceAmount == null
                    ? 'On request'
                    : `${formatPrice(addOn.priceAmount)} ${PRICE_UNIT_LABELS[addOn.priceUnit] || ''}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="form-grid">
        <FormField
          label="Your name"
          name="contactName"
          value={values.contactName}
          onChange={change}
          required
<<<<<<< HEAD
          maxLength={150}
=======
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
          autoComplete="name"
        />
        <FormField
          label="Phone"
          name="contactPhone"
          type="tel"
          value={values.contactPhone}
          onChange={change}
          required
<<<<<<< HEAD
          maxLength={20}
=======
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
          placeholder="10-digit mobile"
          autoComplete="tel"
        />
        <FormField
          label="Email (optional)"
          name="contactEmail"
          type="email"
          value={values.contactEmail}
          onChange={change}
<<<<<<< HEAD
          maxLength={200}
=======
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
          autoComplete="email"
        />
        {isLiveLocation ? (
          <FormField
            label="Kind of location"
            name="locationType"
            value={values.locationType}
            onChange={change}
            options={LIVE_LOCATION_TYPES.map((label) => ({ value: label, label }))}
          />
        ) : (
<<<<<<< HEAD
          <FormField label="City / area" name="city" value={values.city} onChange={change} maxLength={120} placeholder="Where is the shoot?" />
        )}
        {isLiveLocation && (
          <FormField label="City / area" name="city" value={values.city} onChange={change} maxLength={120} placeholder="Where do you need it?" />
        )}
        <FormField label="From" name="startDate" type="date" value={values.startDate} onChange={change} />
        <FormField label="To" name="endDate" type="date" value={values.endDate} onChange={change} />
        <FormField label="Budget (optional)" name="budget" value={values.budget} onChange={change} maxLength={80} placeholder="e.g. ₹50,000" />
=======
          <FormField label="City / area" name="city" value={values.city} onChange={change} placeholder="Where is the shoot?" />
        )}
        {isLiveLocation && (
          <FormField label="City / area" name="city" value={values.city} onChange={change} placeholder="Where do you need it?" />
        )}
        <FormField label="From" name="startDate" type="date" value={values.startDate} onChange={change} />
        <FormField label="To" name="endDate" type="date" value={values.endDate} onChange={change} />
        <FormField label="Budget (optional)" name="budget" value={values.budget} onChange={change} placeholder="e.g. ₹50,000" />
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
      </div>

      <FormField
        label={isLiveLocation ? 'Tell us what you are looking for' : 'Anything else we should know?'}
        name="message"
        as="textarea"
        rows={3}
<<<<<<< HEAD
        maxLength={2000}
=======
>>>>>>> 8d613d2bb8cbf9d712839786d96c04389e5bae37
        value={values.message}
        onChange={change}
        placeholder={
          isLiveLocation
            ? 'Scenes, number of days, look you want, any specifics.'
            : 'Dates are flexible, special requirements, etc.'
        }
      />

      <Alert type="error" message={error} />

      <div className="enquiry-actions">
        <Button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send request'}
        </Button>
        <span className="text-muted">No payment now. We will call you back.</span>
      </div>
    </form>
  );
}
