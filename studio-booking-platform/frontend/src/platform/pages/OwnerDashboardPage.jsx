import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { bookingApi } from '@/services/booking/api/bookingApi';
import { ownerStudioApi } from '@/services/studio/api/ownerStudioApi';
import { formatPrice, formatDateTime } from '@/shared/utils/format';

/**
 * Route: /owner/dashboard.
 * Displays real-time metrics, lists recent bookings, and alerts of new booking holds with a live toast.
 */
export default function OwnerDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [studiosCount, setStudiosCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Toast Notification State
  const [newBookingAlert, setNewBookingAlert] = useState(null);
  const lastSeenBookingIdRef = useRef(null);
  const newBookingAlertRef = useRef(null);
  const prevBookingsStatusRef = useRef({});

  // Sync ref with current state to prevent stale state closures in polling interval
  useEffect(() => {
    newBookingAlertRef.current = newBookingAlert;
  }, [newBookingAlert]);

  // Fetch function
  const fetchDashboardData = async (isPoll = false) => {
    try {
      const [dashboardStats, bookingsPage, studiosCount] = await Promise.all([
        bookingApi.ownerDashboard(),
        bookingApi.listForOwner({ page: 0, size: 5 }),
        // count() is a single COUNT query with no image bytes — much cheaper than list({ size:1 })
        ownerStudioApi.count(),
      ]);

      setStats(dashboardStats);
      setStudiosCount(studiosCount ?? 0);

      const bookingsList = bookingsPage.content || [];
      setRecentBookings(bookingsList);

      // Real-time alert logic
      if (bookingsList.length > 0) {
        const currentStatuses = {};
        bookingsList.forEach(b => {
          currentStatuses[b.id] = b.status;
        });

        if (isPoll) {
          bookingsList.forEach(b => {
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
        const highestCurrentId = Math.max(...bookingsList.map(b => b.id));
        lastSeenBookingIdRef.current = Math.max(lastSeenBookingIdRef.current || 0, highestCurrentId);
      }

      // Sync active alert if its status has changed (e.g. was cancelled or confirmed)
      const currentAlert = newBookingAlertRef.current;
      if (currentAlert) {
        const updatedAlertBooking = bookingsList.find(b => b.id === currentAlert.id);
        if (updatedAlertBooking && updatedAlertBooking.status !== currentAlert.status) {
          setNewBookingAlert(updatedAlertBooking);
        }
      }

      if (!isPoll) {
        setLoading(false);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      if (!isPoll) {
        setError(err);
        setLoading(false);
      }
    }
  };

  // Initial fetch and set polling interval
  useEffect(() => {
    fetchDashboardData(false);

    // 30s is fast enough for a dashboard. 10s fired three times per booking, loading all image blobs each time.
    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <style>{`
        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1.25rem;
          margin-bottom: 2rem;
        }
        .metric-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 1.25rem;
          box-shadow: 0 1px 2px rgba(0,0,0,0.05);
          display: flex;
          flex-direction: column;
        }
        .metric-label {
          font-size: 0.85rem;
          color: #57606a;
          margin-bottom: 0.5rem;
          text-transform: uppercase;
          font-weight: 600;
          letter-spacing: 0.05em;
        }
        .metric-value {
          font-size: 1.75rem;
          font-weight: 700;
          color: #1f2328;
          margin-top: auto;
        }
        .metric-value.earnings {
          color: #2da44e;
        }
        .two-col-layout {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 1.5rem;
        }
        @media (max-width: 900px) {
          .two-col-layout {
            grid-template-columns: 1fr;
          }
        }
        .dashboard-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 0.75rem;
        }
        .dashboard-table th, .dashboard-table td {
          padding: 0.75rem;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
          font-size: 0.9rem;
        }
        .dashboard-table th {
          background-color: #f7f8fa;
          color: #57606a;
          font-weight: 600;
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
        .toast-body strong {
          color: #1f2328;
        }
      `}</style>

      <PageHeader title="Owner Dashboard" subtitle="Real-time analytics and booking tracker for your studios." />

      <DataState loading={loading} error={error}>
        {stats && (
          <>
            {/* Real-time stats cards */}
            <div className="metrics-grid">
              <div className="metric-card">
                <span className="metric-label">Total Earnings</span>
                <span className="metric-value earnings">{formatPrice(stats.earnings)}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Confirmed Bookings</span>
                <span className="metric-value">{stats.upcomingConfirmed}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Awaiting Payment</span>
                <span className="metric-value">{stats.awaitingPayment}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Completed Bookings</span>
                <span className="metric-value">{stats.completed}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Cancelled Bookings</span>
                <span className="metric-value">{stats.cancelled}</span>
              </div>
            </div>

            {/* Content body split */}
            <div className="two-col-layout">
              {/* Left Column: Recent Bookings */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3>Recent Booking Activities</h3>
                  <Link to="/owner/bookings" className="btn btn-secondary btn-sm" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
                    View All
                  </Link>
                </div>

                {recentBookings.length === 0 ? (
                  <p style={{ color: '#57606a', marginTop: '1rem' }}>No recent booking requests found for your studios.</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Studio Name</th>
                          <th>Start Time</th>
                          <th>End Time</th>
                          <th>Price</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentBookings.map((b) => (
                          <tr key={b.id}>
                            <td><strong>#{b.id}</strong></td>
                            <td>{b.studioName}</td>
                            <td>{formatDateTime(b.startTime, b.timezone)}</td>
                            <td>{formatDateTime(b.endTime, b.timezone)}</td>
                            <td>{formatPrice(b.totalAmount)}</td>
                            <td>
                              <StatusBadge value={b.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Right Column: Listings count and Quick links */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="card" style={{ height: 'fit-content' }}>
                  <h3>Studio Listings</h3>
                  <div style={{ fontSize: '2.5rem', fontWeight: 700, margin: '0.5rem 0 1rem 0', color: '#0969da' }}>
                    {studiosCount}
                  </div>
                  <p style={{ color: '#57606a', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                    You have active and draft studio setups listing in the system.
                  </p>
                  <Link to="/owner/studios" className="btn btn-primary btn-block text-center" style={{ display: 'block' }}>
                    Manage Studios
                  </Link>
                </div>

                <div className="card" style={{ height: 'fit-content', backgroundColor: '#f7f8fa' }}>
                  <h4>Owner Quick Action Links</h4>
                  <ul style={{ paddingLeft: '1.25rem', marginTop: '0.5rem', fontSize: '0.85rem', lineHeight: '1.75' }}>
                    <li><Link to="/owner/studios">Edit pricing rules & schedule</Link></li>
                    <li><Link to="/owner/calendar">See calendar booking grid</Link></li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </DataState>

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
              <Link to="/owner/bookings" className="btn btn-primary btn-sm" onClick={() => setNewBookingAlert(null)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                View Bookings
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
