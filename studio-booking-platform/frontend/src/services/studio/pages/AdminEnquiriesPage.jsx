import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { ENQUIRY_STATUS, ENQUIRY_TYPE } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime, formatLocation } from '@/shared/utils/format';
import { adminEnquiryApi } from '../api/enquiryApi';

const STATUS_FILTER = [
  { value: '', label: 'All statuses' },
  { value: ENQUIRY_STATUS.NEW, label: 'New' },
  { value: ENQUIRY_STATUS.IN_REVIEW, label: 'In review' },
  { value: ENQUIRY_STATUS.CONTACTED, label: 'Contacted' },
  { value: ENQUIRY_STATUS.CLOSED, label: 'Closed' },
];

const TYPE_FILTER = [
  { value: '', label: 'All kinds' },
  { value: ENQUIRY_TYPE.LIVE_LOCATION, label: 'Live location' },
  { value: ENQUIRY_TYPE.ADD_ON, label: 'Add-ons' },
];

const STATUS_OPTIONS = STATUS_FILTER.slice(1);

/** Route: /admin/enquiries. The inbox for live-location and add-on requests sent from the site. */
export default function AdminEnquiriesPage() {
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useFetch(
    () => adminEnquiryApi.list({ status: status || undefined, type: type || undefined, page }),
    [status, type, page],
  );

  async function setRowStatus(id, next) {
    setActionError('');
    try {
      await adminEnquiryApi.updateStatus(id, next);
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  const dateRange = (e) =>
    e.startDate ? `${e.startDate}${e.endDate && e.endDate !== e.startDate ? ` to ${e.endDate}` : ''}` : '';

  return (
    <>
      <PageHeader title="Enquiries" subtitle="Live-location and add-on requests. Follow up and move each one along." />
      <Alert type="error" message={actionError} />

      <div className="filter-row">
        <FormField label="Status" name="status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} options={STATUS_FILTER} className="filter-field" />
        <FormField label="Kind" name="type" value={type} onChange={(e) => { setType(e.target.value); setPage(0); }} options={TYPE_FILTER} className="filter-field" />
      </div>

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="No enquiries yet" message="Requests from the live-location and add-ons pages show up here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Kind</th>
                  <th>Contact</th>
                  <th>What they want</th>
                  <th>When</th>
                  <th>Status</th>
                  <th>Set status</th>
                </tr>
              </thead>
              <tbody>
                {data?.content.map((e) => (
                  <tr key={e.id}>
                    <td>{e.type === ENQUIRY_TYPE.LIVE_LOCATION ? 'Live location' : 'Add-ons'}</td>
                    <td>
                      <strong>{e.contactName}</strong>
                      <div className="text-muted">{e.contactPhone}</div>
                      {e.contactEmail && <div className="text-muted">{e.contactEmail}</div>}
                    </td>
                    <td>
                      {e.type === ENQUIRY_TYPE.LIVE_LOCATION && e.locationType && (
                        <div><strong>{e.locationType}</strong></div>
                      )}
                      {e.addOns?.length > 0 && (
                        <div>{e.addOns.map((a) => a.name).join(', ')}</div>
                      )}
                      <div className="text-muted">
                        {formatLocation(e.city, dateRange(e), e.budget && `Budget ${e.budget}`)}
                      </div>
                      {e.studioId && <div className="text-muted">With studio #{e.studioId}</div>}
                      {e.message && <div className="enquiry-msg">{e.message}</div>}
                    </td>
                    <td>{formatDateTime(e.createdAt)}</td>
                    <td>
                      <StatusBadge value={e.status} />
                    </td>
                    <td>
                      <select
                        className="input input-sm"
                        value={e.status}
                        onChange={(event) => setRowStatus(e.id, event.target.value)}
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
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
