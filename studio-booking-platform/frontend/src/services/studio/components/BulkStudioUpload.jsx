import { useRef, useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import { ownerStudioApi } from '../api/ownerStudioApi';

/**
 * Download a spreadsheet, fill it in, upload it back to create several studios at once.
 *
 * Uploaded studios are drafts pending approval, exactly like one added by hand, so this is a convenience, not a way
 * around moderation. The server does the real validation and the security checks on the file; this component only
 * shows the per-row result it returns. `onImported` lets the page reload its list when something was created.
 */
export default function BulkStudioUpload({ onImported }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  async function downloadTemplate() {
    setError('');
    try {
      const blob = await ownerStudioApi.bulkTemplate();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'studio-upload-template.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // let the same file be re-picked after a fix
    if (!file) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const report = await ownerStudioApi.bulkImport(file);
      setResult(report);
      if (report.created > 0 && onImported) onImported();
    } catch (caught) {
      // A whole-file rejection (wrong type, too big, macro, ...) comes back as one message.
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card bulk">
      <div className="bulk-head">
        <div>
          <h2 className="card-title" style={{ marginBottom: 2 }}>Bulk upload</h2>
          <p className="text-muted" style={{ margin: 0 }}>Add several studios at once from a spreadsheet.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide' : 'Open'}
        </Button>
      </div>

      {open && (
        <div className="bulk-body">
          <ol className="bulk-steps">
            <li>
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                Download template
              </Button>
              <span className="text-muted"> — one studio per row. The second sheet lists the category and amenity names you can use.</span>
            </li>
            <li>
              Fill it in, then upload it:
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="bulk-file"
                onChange={onFile}
                disabled={busy}
              />
              {busy && <span className="text-muted"> Checking and importing…</span>}
            </li>
          </ol>
          <p className="bulk-note">
            Uploaded studios are saved as drafts pending approval, the same as any new listing. Photos are added
            afterwards on each studio — they are never taken from the spreadsheet. Only .xlsx files up to 2&nbsp;MB and
            200 rows are accepted.
          </p>

          <Alert type="error" message={error} />

          {result && (
            <div className="bulk-result">
              <p className="bulk-summary">
                <strong>{result.created}</strong> created
                {result.failed > 0 && <> · <strong>{result.failed}</strong> need a fix</>}
                {' '}of {result.totalRows} row{result.totalRows === 1 ? '' : 's'}.
              </p>
              {result.rows.some((row) => !row.ok) && (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Row</th>
                        <th>Name</th>
                        <th>What to fix</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows
                        .filter((row) => !row.ok)
                        .map((row) => (
                          <tr key={row.rowNumber}>
                            <td>{row.rowNumber}</td>
                            <td>{row.name || <span className="text-muted">(blank)</span>}</td>
                            <td>{row.errors.join('; ')}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
