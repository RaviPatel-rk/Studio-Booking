import { useState, useEffect, useRef } from 'react';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import Pagination from '@/shared/components/Pagination';
import Alert from '@/shared/components/Alert';
import Spinner from '@/shared/components/Spinner';
import { bookingApi } from '@/services/booking/api/bookingApi';
import { formatPrice, formatDateTime } from '@/shared/utils/format';
import { Link } from 'react-router-dom';

const STATUS_FILTERS = ['ALL', 'HOLD', 'PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

export default function OwnerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pagination & Filtering
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);

  // Live alerts
  const [newBookingAlert, setNewBookingAlert] = useState(null);
  const lastSeenBookingIdRef = useRef(null);
  const newBookingAlertRef = useRef(null);
  const prevBookingsStatusRef = useRef({});

  // Sync ref with current state to prevent stale state closures in polling interval
  useEffect(() => {
    newBookingAlertRef.current = newBookingAlert;
  }, [newBookingAlert]);

  const fetchBookings = async (isPoll = false) => {
    try {
      const params = {
        page,
        size: 15,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      };

      const response = await bookingApi.listForOwner(params);
      const contentList = response.content || [];
      setBookings(contentList);
      setTotalPages(response.totalPages || 1);

      // Real-time notification check
      if (contentList.length > 0) {
        const currentStatuses = {};
        contentList.forEach(b => {
          currentStatuses[b.id] = b.status;
        });

        if (isPoll) {
          contentList.forEach(b => {
            const oldStatus = prevBookingsStatusRef.current[b.id];
            if (oldStatus && oldStatus !== b.status) {
              // A booking status changed! (e.g., Cancelled or Confirmed)
              setNewBookingAlert(b);
            } else if (!oldStatus && lastSeenBookingIdRef.current !== null && b.id > lastSeenBookingIdRef.current) {
              // A brand new booking was received
              setNewBookingAlert(b);
            }
          });
        }

        // Update baseline states
        prevBookingsStatusRef.current = { ...prevBookingsStatusRef.current, ...currentStatuses };
        const highestCurrentId = Math.max(...contentList.map(b => b.id));
        lastSeenBookingIdRef.current = Math.max(lastSeenBookingIdRef.current || 0, highestCurrentId);
      }

      // Sync active alert if its status has changed (e.g. was cancelled or confirmed)
      const currentAlert = newBookingAlertRef.current;
      if (currentAlert) {
        const updatedAlertBooking = contentList.find(b => b.id === currentAlert.id);
        if (updatedAlertBooking && updatedAlertBooking.status !== currentAlert.status) {
          setNewBookingAlert(updatedAlertBooking);
        }
      }

      if (!isPoll) {
        setLoading(false);
      }
    } catch (err) {
      console.error('Failed to load owner bookings:', err);
      if (!isPoll) {
        setError(err);
        setLoading(false);
      }
    }
  };

  // Initial and reactive fetch
  useEffect(() => {
    setLoading(true);
    fetchBookings(false);
  }, [statusFilter, page]);

  // Polling for real-time notifications
  useEffect(() => {
    const interval = setInterval(() => {
      fetchBookings(true);
    }, 10000); // Poll every 10 seconds for real-time updates

    return () => clearInterval(interval);
  }, [statusFilter, page]);

  // Complete a booking action
  const handleComplete = async (bookingId) => {
    if (!window.confirm(`Mark Booking #${bookingId} as completed?`)) return;
    
    setActionLoading(bookingId);
    try {
      await bookingApi.complete(bookingId);
      // Refresh after action
      fetchBookings(false);
    } catch (err) {
      console.error('Failed to complete booking:', err);
      alert(err.message || 'Failed to complete booking. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <>
      <style>{`
        .filters-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
          background-color: #f7f8fa;
          padding: 0.75rem;
          border-radius: 6px;
          border: 1px solid #e5e7eb;
        }
        .filter-btn {
          background: #ffffff;
          border: 1px solid #d0d7de;
          padding: 0.35rem 0.75rem;
          border-radius: 4px;
          font-size: 0.85rem;
          cursor: pointer;
          color: #57606a;
          font-weight: 500;
          transition: all 0.15s ease;
        }
        .filter-btn:hover {
          background-color: #f6f8fa;
          color: #1f2328;
          border-color: #8c959f;
        }
        .filter-btn.active {
          background-color: #0969da;
          color: #ffffff;
          border-color: #0969da;
        }
        .bookings-table {
          width: 100%;
          border-collapse: collapse;
        }
        .bookings-table th, .bookings-table td {
          padding: 0.85rem;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
          font-size: 0.9rem;
        }
        .bookings-table th {
          background-color: #f7f8fa;
          color: #57606a;
          font-weight: 600;
        }
        .bookings-table tr:hover {
          background-color: #fafbfc;
        }
        .action-cell {
          text-align: right;
        }
        .live-toast {
          position: fixed;
          bottom: 24px;
          right: 24px;
          width: 380px;
          background: #ffffff;
          border: 2px solid #2da44e;
          border-radius: 12px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          z-index: 1000;
          padding: 1.25rem;
          animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes slideIn {
          from { transform: translateY(100px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .toast-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.75rem;
          border-bottom: 1px solid #f0f1f2;
          padding-bottom: 0.5rem;
        }
        .toast-title {
          font-weight: 700;
          color: #2da44e;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.95rem;
        }
        .pulsing-dot {
          width: 10px;
          height: 10px;
          background-color: #2da44e;
          border-radius: 50%;
          display: inline-block;
          animation: pulse 1.5s infinite;
        }
        .pulsing-dot.cancelled {
          background-color: #cf222e;
          animation: pulse-red 1.5s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(0.9); box-shadow: 0 0 0 0 rgba(45, 164, 78, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(45, 164, 78, 0); }
          100% { transform: scale(0.9); box-shadow: 0 0 0 0 rgba(45, 164, 78, 0); }
        }
        @keyframes pulse-red {
          0% { transform: scale(0.9); box-shadow: 0 0 0 0 rgba(207, 34, 46, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(207, 34, 46, 0); }
          100% { transform: scale(0.9); box-shadow: 0 0 0 0 rgba(207, 34, 46, 0); }
        }
        .toast-close-btn {
          background: none;
          border: none;
          color: #57606a;
          font-size: 1.25rem;
          cursor: pointer;
          font-weight: bold;
          line-height: 1;
        }
        .toast-close-btn:hover {
          color: #1f2328;
        }
        .toast-body {
          font-size: 0.85rem;
          color: #1f2328;
          line-height: 1.5;
        }
        .toast-body p {
          margin: 0.25rem 0;
        }
      `}</style>

      <PageHeader 
        title="Received Bookings" 
        subtitle="Track, filter, and manage reservation holds and confirmed slots for your studios." 
      />

      {/* Filter Buttons */}
      <div className="filters-bar">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter}
            className={`filter-btn ${statusFilter === filter ? 'active' : ''}`}
            onClick={() => {
              setStatusFilter(filter);
              setPage(0);
            }}
          >
            {filter === 'ALL' ? 'All Bookings' : filter.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {error && <Alert type="danger" message="Failed to load bookings. Please check that booking-service is running." />}

      {loading ? (
        <Spinner />
      ) : (
        <div className="card">
          {bookings.length === 0 ? (
            <p style={{ color: '#57606a', textAlign: 'center', padding: '2rem 0' }}>
              No bookings found matching the selected status.
            </p>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="bookings-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Studio Name</th>
                      <th>Customer</th>
                      <th>Scheduled Date & Time</th>
                      <th>Earnings</th>
                      <th>Status</th>
                      <th className="action-cell">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td><strong>#{b.id}</strong></td>
                        <td>{b.studioName}</td>
                        <td>{b.customerName || `User #${b.customerId}`}</td>
                        <td>{formatDateTime(b.startTime, b.timezone)}</td>
                        <td><strong>{formatPrice(b.totalAmount)}</strong></td>
                        <td>
                          <StatusBadge value={b.status} />
                        </td>
                        <td className="action-cell">
                          {b.status === 'CONFIRMED' && (
                            <button
                              className="btn btn-sm btn-primary"
                              disabled={actionLoading === b.id}
                              onClick={() => handleComplete(b.id)}
                            >
                              {actionLoading === b.id ? 'Saving...' : 'Mark Done'}
                            </button>
                          )}
                          {b.status === 'HOLD' && (
                            <span style={{ fontSize: '0.8rem', color: '#57606a', fontStyle: 'italic' }}>
                              Awaiting payment
                            </span>
                          )}
                          {b.status === 'PENDING_PAYMENT' && (
                            <span style={{ fontSize: '0.8rem', color: '#0969da', fontStyle: 'italic' }}>
                              Paying...
                            </span>
                          )}
                          {b.status === 'COMPLETED' && (
                            <span style={{ fontSize: '0.8rem', color: '#2da44e', fontWeight: 600 }}>
                              Completed
                            </span>
                          )}
                          {b.status === 'CANCELLED' && (
                            <span style={{ fontSize: '0.8rem', color: '#cf222e', fontStyle: 'italic' }} title={b.cancelReason}>
                              Cancelled
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div style={{ marginTop: '1.5rem' }}>
                  <Pagination 
                    currentPage={page} 
                    totalPages={totalPages} 
                    onPageChange={(p) => setPage(p)} 
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Real-time Sliding Pop-up/Toast Notification */}
      {newBookingAlert && (
        <div className="live-toast" style={newBookingAlert.status === 'CANCELLED' ? { borderColor: '#cf222e' } : {}}>
          <div className="toast-header">
            <span className="toast-title" style={newBookingAlert.status === 'CANCELLED' ? { color: '#cf222e' } : {}}>
              <span className={`pulsing-dot ${newBookingAlert.status === 'CANCELLED' ? 'cancelled' : ''}`}></span>
              {newBookingAlert.status === 'CANCELLED' ? 'Booking Cancelled Alert!' : 'Live Booking Received!'}
            </span>
            <button className="toast-close-btn" onClick={() => setNewBookingAlert(null)}>&times;</button>
          </div>
          <div className="toast-body">
            <p><strong>Studio:</strong> {newBookingAlert.studioName}</p>
            <p><strong>Booking ID:</strong> #{newBookingAlert.id}</p>
            <p><strong>Amount:</strong> {formatPrice(newBookingAlert.totalAmount)}</p>
            <p><strong>Slots:</strong> {formatDateTime(newBookingAlert.startTime, newBookingAlert.timezone)}</p>
            {newBookingAlert.status === 'CANCELLED' ? (
              <p style={{ fontSize: '0.75rem', color: '#cf222e', fontStyle: 'italic', marginTop: '0.5rem', fontWeight: 600 }}>
                This booking has been cancelled and the slot is released.
              </p>
            ) : (
              <p style={{ fontSize: '0.75rem', color: '#57606a', fontStyle: 'italic', marginTop: '0.5rem' }}>
                The slot is now held and blocked in the schedule.
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.75rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setNewBookingAlert(null)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                Dismiss
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => { setNewBookingAlert(null); fetchBookings(false); }} style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                Refresh List
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
