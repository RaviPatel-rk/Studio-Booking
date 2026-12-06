import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import LinkButton from '@/shared/components/LinkButton';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { APPROVAL_STATUS, STUDIO_STATUS } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatLocation } from '@/shared/utils/format';
import { ownerStudioApi } from '../api/ownerStudioApi';
import BulkStudioUpload from '../components/BulkStudioUpload';

/** Route: /owner/studios - the owner's own listings with publish, take down and delete actions. */
export default function OwnerStudiosPage() {
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState('');
  const { data, loading, error, reload } = useFetch(() => ownerStudioApi.list({ page }), [page]);

  /** Runs an action, then reloads the list. Shows the server's message if it fails. */
  async function perform(action) {
    setActionError('');
    try {
      await action();
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  function confirmDelete(studio) {
    if (window.confirm(`Delete the draft "${studio.name}"? This cannot be undone.`)) {
      perform(() => ownerStudioApi.remove(studio.id));
    }
  }

  return (
    <>
      <PageHeader title="My studios" subtitle="Create listings and publish them for admin approval.">
        <LinkButton to="/owner/studios/create">Add a studio</LinkButton>
      </PageHeader>
      <Alert type="error" message={actionError} />

      <BulkStudioUpload onImported={reload} />

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="You have no studios yet" message="Add your first studio to start receiving bookings." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Studio</th>
                  <th>Listing</th>
                  <th>Approval</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.content.map((studio) => (
                  <tr key={studio.id}>
                    <td>
                      <strong>{studio.name}</strong>
                      <div className="text-muted">{formatLocation(studio.city, studio.state)}</div>
                    </td>
                    <td>
                      <StatusBadge value={studio.status} />
                    </td>
                    <td>
                      <StatusBadge value={studio.approvalStatus} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link to={`/owner/studios/${studio.id}/edit`} className="btn btn-outline btn-sm">
                          Edit
                        </Link>
                        <Link to={`/owner/studios/${studio.id}/schedule`} className="btn btn-outline btn-sm">
                          Schedule and prices
                        </Link>
                        <StatusActions studio={studio} perform={perform} onDelete={() => confirmDelete(studio)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </>
  );
}

/** Which buttons make sense depends on the studio's current status. */
function StatusActions({ studio, perform, onDelete }) {
  const publish = (label) => (
    <Button size="sm" onClick={() => perform(() => ownerStudioApi.updateStatus(studio.id, STUDIO_STATUS.ACTIVE))}>
      {label}
    </Button>
  );

  if (studio.status === STUDIO_STATUS.DRAFT) {
    return (
      <>
        {publish('Publish')}
        <Button size="sm" variant="danger" onClick={onDelete}>
          Delete
        </Button>
      </>
    );
  }

  if (studio.status === STUDIO_STATUS.INACTIVE) return publish('Publish again');

  // ACTIVE. A rejected studio can be published again to ask for another review.
  if (studio.approvalStatus === APPROVAL_STATUS.REJECTED) return publish('Publish again');

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => perform(() => ownerStudioApi.updateStatus(studio.id, STUDIO_STATUS.INACTIVE))}
    >
      Take down
    </Button>
  );
}
