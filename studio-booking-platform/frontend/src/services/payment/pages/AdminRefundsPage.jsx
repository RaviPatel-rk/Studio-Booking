import { useState } from 'react';
import { paymentApi } from '@/services/payment/api/paymentApi';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import Alert from '@/shared/components/Alert';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatPrice } from '@/shared/utils/format';

/** Route: /admin/refunds - view refunded payments and issue new refunds. */
export default function AdminRefundsPage() {
  const [page, setPage] = useState(0);
  const [refundTarget, setRefundTarget] = useState(null); // { id, amount } of the payment to refund
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { data, loading, error, refetch } = useFetch(
    () => paymentApi.listForAdmin({ status: 'CAPTURED', page, size: 20 }),
    [page],
  );

  const { submit: doRefund, submitting, error: refundError } = useSubmit(
    async () => {
      await paymentApi.refund(refundTarget.id, {
        amount: refundAmount ? parseFloat(refundAmount) : undefined,
        reason: refundReason,
      });
      setSuccessMsg(`Refund issued for payment #${refundTarget.id}`);
      setRefundTarget(null);
      setRefundAmount('');
      setRefundReason('');
      refetch();
    },
  );

  return (
    <>
      <PageHeader title="Refunds" subtitle="Issue refunds for captured payments. Only ADMIN may do this." />

      {successMsg && (
        <Alert type="success" message={successMsg} onClose={() => setSuccessMsg('')} />
      )}

      {refundTarget && (
        <div className="card" style={{ marginBottom: '1.5rem', border: '1px solid #cf222e' }}>
          <h3 style={{ margin: '0 0 1rem', color: '#cf222e' }}>
            Refund payment #{refundTarget.id}
          </h3>
          <p style={{ marginBottom: '1rem', color: '#57606a' }}>
            Original amount: <strong>{formatPrice(refundTarget.amount)}</strong>. Leave the amount
            field empty to refund the full amount.
          </p>
          {refundError && <Alert type="danger" message={refundError} />}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', fontWeight: 500 }}>
                Refund amount (₹) — leave empty for full refund
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder={`Up to ${refundTarget.amount}`}
                style={{ padding: '0.45rem 0.6rem', border: '1px solid #d0d7de', borderRadius: '4px', width: '180px' }}
              />
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.3rem', fontWeight: 500 }}>
                Reason <span style={{ color: '#cf222e' }}>*</span>
              </label>
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Reason for refund"
                style={{ padding: '0.45rem 0.6rem', border: '1px solid #d0d7de', borderRadius: '4px', width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="btn btn-danger"
                disabled={submitting || !refundReason.trim()}
                onClick={doRefund}
              >
                {submitting ? 'Processing…' : 'Issue refund'}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => { setRefundTarget(null); setRefundAmount(''); setRefundReason(''); }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <DataState loading={loading} error={error}>
        {data?.content?.length === 0 ? (
          <EmptyState title="No captured payments" message="No payments are eligible for refund." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Booking</th>
                  <th>Razorpay Payment</th>
                  <th>Amount</th>
                  <th>Owner Payout</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data?.content?.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.id}</td>
                    <td>#{p.bookingId}</td>
                    <td style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>
                      {p.razorpayPaymentId || '—'}
                    </td>
                    <td>{formatPrice(p.amount)}</td>
                    <td>{formatPrice(p.ownerPayout)}</td>
                    <td>
                      <StatusBadge value={p.status} />
                    </td>
                    <td>
                      {p.status === 'CAPTURED' && (
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => setRefundTarget(p)}
                          disabled={!!refundTarget}
                        >
                          Refund
                        </button>
                      )}
                      {p.status === 'REFUNDED' && (
                        <span style={{ fontSize: '0.82rem', color: '#57606a' }}>
                          Refunded {formatPrice(p.refundAmount)}
                        </span>
                      )}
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
