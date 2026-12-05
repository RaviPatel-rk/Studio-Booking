import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { APPROVAL_STATUS } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime, formatLocation } from '@/shared/utils/format';
import { adminStudioApi } from '../api/adminStudioApi';

const FILTER_OPTIONS = [
  { value: '', label: 'All studios' },
  { value: APPROVAL_STATUS.PENDING, label: 'Waiting for approval' },
  { value: APPROVAL_STATUS.APPROVED, label: 'Approved' },
  { value: APPROVAL_STATUS.REJECTED, label: 'Rejected' },
];

/**
 * Shared by two routes:
 *   /admin/studios          - every studio, with a filter
 *   /admin/studios/pending  - only studios waiting for a decision (`pendingOnly`)
 */
export default function AdminStudiosPage({ pendingOnly = false }) {
  const [approvalStatus, setApprovalStatus] = useState('');
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useFetch(
    () => (pendingOnly ? adminStudioApi.listPending({ page }) : adminStudioApi.list({ approvalStatus, page })),
    [pendingOnly, approvalStatus, page],
  );

  async function decide(action) {
    setActionError('');
    try {
      await action();
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  function changeFilter(event) {
    setApprovalStatus(event.target.value);
    setPage(0);
  }

  return (
    <>
      <PageHeader
        title={pendingOnly ? 'Studios waiting for approval' : 'All studios'}
        subtitle="Approve a studio to make it public. Rejecting also takes an approved studio down."
      />
      <Alert type="error" message={actionError} />

      {!pendingOnly && (
        <FormField
          label="Show"
          name="approvalStatus"
          value={approvalStatus}
          onChange={changeFilter}
          options={FILTER_OPTIONS}
          className="filter-field"
        />
      )}

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="Nothing here" message={pendingOnly ? 'No studios are waiting for approval.' : undefined} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Studio</th>
                  <th>Owner</th>
                  <th>Listing</th>
                  <th>Approval</th>
                  <th>Updated</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {data?.content.map((studio) => (
                  <tr key={studio.id}>
                    <td>
                      <strong>{studio.name}</strong>
                      <div className="text-muted">{formatLocation(studio.city, studio.state)}</div>
                    </td>
                    <td>#{studio.ownerId}</td>
                    <td>
                      <StatusBadge value={studio.status} />
                    </td>
                    <td>
                      <StatusBadge value={studio.approvalStatus} />
                    </td>
                    <td>{formatDateTime(studio.updatedAt)}</td>
                    <td>
                      <div className="table-actions">
                        {studio.approvalStatus !== APPROVAL_STATUS.APPROVED && (
                          <Button size="sm" onClick={() => decide(() => adminStudioApi.approve(studio.id))}>
                            Approve
                          </Button>
                        )}
                        {studio.approvalStatus !== APPROVAL_STATUS.REJECTED && (
                          <Button size="sm" variant="danger" onClick={() => decide(() => adminStudioApi.reject(studio.id))}>
                            Reject
                          </Button>
                        )}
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
