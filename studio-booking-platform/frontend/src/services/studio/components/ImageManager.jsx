import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { ownerStudioApi } from '../api/ownerStudioApi';

const EMPTY_LINK = { imageUrl: '', primary: false };

/**
 * Owner tool: add (upload BLOB or provide URL) or remove pictures of one studio.
 * `onChanged` receives the updated studio.
 */
export default function ImageManager({ studio, onChanged }) {
  const { values, setValues, handleChange } = useFormValues(EMPTY_LINK);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [primaryUpload, setPrimaryUpload] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      onChanged(await action());
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    setSelectedFiles((prev) => [...prev, ...files]);
    const previews = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }));
    setFilePreviews((prev) => [...prev, ...previews]);
    event.target.value = '';
  }

  function removeSelectedFile(index) {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => {
      const item = prev[index];
      if (item?.url) URL.revokeObjectURL(item.url);
      return prev.filter((_, i) => i !== index);
    });
  }

  function uploadFiles(event) {
    event.preventDefault();
    if (!selectedFiles.length) return;

    run(async () => {
      const updated = await ownerStudioApi.uploadImages(studio.id, selectedFiles, primaryUpload);
      filePreviews.forEach((item) => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
      setSelectedFiles([]);
      setFilePreviews([]);
      setPrimaryUpload(false);
      return updated;
    });
  }

  function addLink(event) {
    event.preventDefault();
    if (!values.imageUrl.trim()) return;

    run(async () => {
      const updated = await ownerStudioApi.addImage(studio.id, values);
      setValues(EMPTY_LINK);
      return updated;
    });
  }

  return (
    <div className="card">
      <h3 className="card-title">Studio Photos</h3>
      <p className="text-muted">
        Manage photos for your studio. Upload image files (saved as BLOBs in the database) or add photo web links.
      </p>
      <Alert type="error" message={error} />

      {/* Existing Studio Photos */}
      <div className="image-list">
        {studio.images.map((image) => (
          <div key={image.id} className="image-item">
            <img src={image.imageUrl} alt="Studio" />
            <div className="image-item-actions">
              {image.primary ? (
                <span className="badge badge-brand">Main photo</span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => run(() => ownerStudioApi.setPrimaryImage(studio.id, image.id))}
                >
                  Set as main
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => run(() => ownerStudioApi.removeImage(studio.id, image.id))}
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
        {studio.images.length === 0 && <p className="text-muted">No photos added yet.</p>}
      </div>

      <hr style={{ margin: 'var(--space-4) 0', borderColor: 'var(--color-border)' }} />

      {/* Provision 1: Upload Image Files (BLOB) */}
      <form onSubmit={uploadFiles} className="mb-4">
        <h4>Upload photo files (stored as BLOB in DB)</h4>
        <div className="field">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="field-input"
            disabled={busy}
          />
          <small className="field-hint">You can choose multiple images (JPEG, PNG, WebP) to upload.</small>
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
                  title="Remove"
                  disabled={busy}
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

        {selectedFiles.length > 0 && (
          <div className="row gap-3 align-center mt-3">
            <label className="checkbox-row" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={primaryUpload}
                onChange={(e) => setPrimaryUpload(e.target.checked)}
                disabled={busy}
              />
              Set first uploaded photo as main photo
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? 'Uploading...' : `Upload ${selectedFiles.length} photo(s)`}
            </Button>
          </div>
        )}
      </form>

      <hr style={{ margin: 'var(--space-4) 0', borderColor: 'var(--color-border)' }} />

      {/* Provision 2: Photo Web Link */}
      <form onSubmit={addLink}>
        <h4>Or add photo link (URL)</h4>
        <FormField
          label="Photo URL"
          name="imageUrl"
          type="url"
          value={values.imageUrl}
          onChange={handleChange}
          placeholder="https://example.com/photo.jpg"
          hint="Link to a photo hosted online (starts with http:// or https://)"
          required
          disabled={busy}
        />
        <label className="checkbox-row">
          <input
            type="checkbox"
            name="primary"
            checked={values.primary}
            onChange={handleChange}
            disabled={busy}
          />
          Use as the main photo
        </label>
        <Button type="submit" variant="outline" disabled={busy || !values.imageUrl.trim()}>
          Add photo link
        </Button>
      </form>
    </div>
  );
}
