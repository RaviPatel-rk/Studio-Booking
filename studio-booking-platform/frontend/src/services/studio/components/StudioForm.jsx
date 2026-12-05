import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import CheckboxGroup from '@/shared/components/CheckboxGroup';
import FormField from '@/shared/components/FormField';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';

/** Turns the number fields, which are text in the form, into numbers or null for the backend. */
const toNumberOrNull = (value) => (value === '' || value === null ? null : Number(value));

function toFormValues(studio) {
  return {
    name: studio?.name ?? '',
    description: studio?.description ?? '',
    addressLine1: studio?.addressLine1 ?? '',
    addressLine2: studio?.addressLine2 ?? '',
    city: studio?.city ?? '',
    state: studio?.state ?? '',
    postalCode: studio?.postalCode ?? '',
    country: studio?.country ?? 'India',
    latitude: studio?.latitude ?? '',
    longitude: studio?.longitude ?? '',
    capacity: studio?.capacity ?? '',
    areaSqft: studio?.areaSqft ?? '',
    cancellationPolicy: studio?.cancellationPolicy ?? '',
    timezone: studio?.timezone ?? 'Asia/Kolkata',
  };
}

/** Builds the request body the backend expects (see StudioRequest.java). */
function toRequest(values, categoryIds, amenityIds) {
  return {
    ...values,
    postalCode: values.postalCode || null,
    latitude: toNumberOrNull(values.latitude),
    longitude: toNumberOrNull(values.longitude),
    capacity: toNumberOrNull(values.capacity),
    areaSqft: toNumberOrNull(values.areaSqft),
    categoryIds,
    amenityIds,
  };
}

/**
 * The form used to create and to edit a studio.
 *   studio: the studio being edited, or undefined for a new one
 *   categories / amenities: the lists to choose from
 *   onSubmit(request): sends the request to the backend (throws on failure)
 */
export default function StudioForm({ studio, categories, amenities, submitLabel, onSubmit }) {
  const { values, handleChange } = useFormValues(toFormValues(studio));
  const [categoryIds, setCategoryIds] = useState(studio?.categories.map((category) => category.id) ?? []);
  const [amenityIds, setAmenityIds] = useState(studio?.amenities.map((amenity) => amenity.id) ?? []);

  // Multi-image upload (blob) and image links for new studios
  const isCreating = !studio;
  const [imageFiles, setImageFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [imageUrls, setImageUrls] = useState([]);
  const [urlInput, setUrlInput] = useState('');

  function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    setImageFiles((prev) => [...prev, ...files]);
    const previews = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }));
    setFilePreviews((prev) => [...prev, ...previews]);
    event.target.value = '';
  }

  function removeSelectedFile(index) {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => {
      const item = prev[index];
      if (item?.url) URL.revokeObjectURL(item.url);
      return prev.filter((_, i) => i !== index);
    });
  }

  function addUrl(event) {
    event.preventDefault();
    if (!urlInput.trim()) return;
    setImageUrls((prev) => [...prev, urlInput.trim()]);
    setUrlInput('');
  }

  function removeUrl(index) {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  }

  const { submit, submitting, error, fieldErrors } = useSubmit(() => {
    const request = toRequest(values, categoryIds, amenityIds);
    if (isCreating) {
      return onSubmit({
        ...request,
        imageFiles,
        imageUrls,
      });
    }
    return onSubmit(request);
  });

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  const text = (name, label, extra = {}) => (
    <FormField label={label} name={name} value={values[name]} onChange={handleChange} error={fieldErrors[name]} {...extra} />
  );

  return (
    <form onSubmit={handleSubmit}>
      <Alert type="error" message={error} />

      <div className="card studio-form-section">
        <h3 className="card-title">Basics</h3>
        {text('name', 'Studio name', { required: true })}
        {text('description', 'Description', { as: 'textarea' })}
        <div className="form-grid">
          {text('capacity', 'Capacity (people)', { type: 'number', min: 1 })}
          {text('areaSqft', 'Area (sq ft)', { type: 'number', min: 0, step: '0.01' })}
        </div>
        <CheckboxGroup
          legend="Categories (choose at least one)"
          items={categories.map((category) => ({ id: category.id, label: category.name }))}
          selectedIds={categoryIds}
          onChange={setCategoryIds}
          error={fieldErrors.categoryIds}
        />
        <CheckboxGroup
          legend="Amenities"
          items={amenities.map((amenity) => ({ id: amenity.id, label: amenity.name }))}
          selectedIds={amenityIds}
          onChange={setAmenityIds}
        />
      </div>

      <div className="card studio-form-section">
        <h3 className="card-title">Location</h3>
        <div className="form-grid">
          {text('addressLine1', 'Address line 1', { className: 'span-2' })}
          {text('addressLine2', 'Address line 2', { className: 'span-2' })}
          {text('city', 'City', { required: true })}
          {text('state', 'State', { required: true })}
          {text('postalCode', 'Postal code')}
          {text('country', 'Country')}
          {text('latitude', 'Latitude', { type: 'number', step: 'any', hint: 'Enter latitude and longitude together.' })}
          {text('longitude', 'Longitude', { type: 'number', step: 'any' })}
        </div>
      </div>

      <div className="card studio-form-section">
        <h3 className="card-title">Policies</h3>
        {text('cancellationPolicy', 'Cancellation policy', { as: 'textarea' })}
        {text('timezone', 'Timezone')}
      </div>

      {isCreating && (
        <div className="card studio-form-section">
          <h3 className="card-title">Studio Photos</h3>
          <p className="text-muted">
            Add photos for your studio. You can upload image files (stored directly in the database as BLOBs) and/or provide hosted image URLs.
          </p>

          <div className="field">
            <label className="field-label">Upload image files (stored as BLOB in DB)</label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              className="field-input"
            />
            <small className="field-hint">You can select multiple photos (JPEG, PNG, WebP).</small>
          </div>

          {filePreviews.length > 0 && (
            <div className="file-preview-list">
              {filePreviews.map((preview, index) => (
                <div key={index} className="file-preview-item">
                  <img src={preview.url} alt={preview.name} />
                  <button
                    type="button"
                    className="file-preview-remove"
                    onClick={() => removeSelectedFile(index)}
                    title="Remove photo"
                  >
                    ×
                  </button>
                  <small className="text-muted" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {preview.name}
                  </small>
                </div>
              ))}
            </div>
          )}

          <div className="field mt-4">
            <label className="field-label">Or provide photo link (URL)</label>
            <div className="row gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="field-input"
                style={{ flex: 1 }}
              />
              <Button type="button" variant="outline" size="sm" onClick={addUrl}>
                Add link
              </Button>
            </div>
          </div>

          {imageUrls.length > 0 && (
            <div className="file-preview-list">
              {imageUrls.map((url, index) => (
                <div key={index} className="file-preview-item">
                  <img src={url} alt={`URL ${index + 1}`} />
                  <button
                    type="button"
                    className="file-preview-remove"
                    onClick={() => removeUrl(index)}
                    title="Remove photo link"
                  >
                    ×
                  </button>
                  <small className="text-muted" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {url}
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="form-actions">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
