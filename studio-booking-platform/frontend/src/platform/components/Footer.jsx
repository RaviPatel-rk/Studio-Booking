import { Link } from 'react-router-dom';
import { DISTRICTS, SHOOT_TYPES } from '@/shared/constants';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="footer-brand">
              <span className="navbar-mark">SB</span>
              Studio Booking
            </Link>
            <p className="footer-blurb">
              Shoot locations and studios across Mumbai and the belt around it, booked by the hour at the rate on
              screen.
            </p>
          </div>

          <div>
            <div className="footer-title">Locations</div>
            <ul className="footer-list">
              {DISTRICTS.slice(0, 5).map((district) => (
                <li key={district.value}>
                  <Link to={`/studios?cities=${encodeURIComponent(district.value)}`}>{district.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="footer-title">Shoots</div>
            <ul className="footer-list">
              {SHOOT_TYPES.slice(0, 5).map((type) => (
                <li key={type.value}>
                  <Link to={`/studios?shoot=${type.value}`}>{type.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="footer-title">Platform</div>
            <ul className="footer-list">
              <li>
                <Link to="/studios">Browse all spaces</Link>
              </li>
              <li>
                <Link to="/list-your-studio">List your space</Link>
              </li>
              <li>
                <Link to="/login">Log in</Link>
              </li>
              <li>
                <Link to="/register">Create an account</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-inner">
          <span>© {new Date().getFullYear()} Studio Booking</span>
          <span>Phase 1 · Mumbai, Thane, Navi Mumbai, Panvel, Lonavala, Karjat, Alibaug</span>
        </div>
      </div>
    </footer>
  );
}
