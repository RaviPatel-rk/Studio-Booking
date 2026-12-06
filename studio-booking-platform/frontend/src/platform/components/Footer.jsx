import { Link } from 'react-router-dom';
import { DISTRICTS, SHOOT_TYPES } from '@/shared/constants';

/* Point these at the real accounts once they exist. They are the places a
   Mumbai production crowd actually looks for a company, which is why these
   three and not a generic row of five. */
const SOCIAL = [
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    icon: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" /></>,
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    icon: <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10.5 9.5 5 2.5-5 2.5Z" /></>,
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com',
    icon: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M7.5 10.5V17M7.5 7.2v.1M11.5 17v-3.6a2.1 2.1 0 0 1 4.2 0V17" /></>,
  },
];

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
            <p className="footer-tagline">Shoot. Book. Create.</p>
            <p className="footer-blurb">
              Shoot locations and studios across Mumbai and the belt around it, booked by the hour at the rate on
              screen.
            </p>
            <div className="footer-social">
              {SOCIAL.map((item) => (
                <a key={item.label} href={item.href} className="footer-social-link" aria-label={item.label} rel="noreferrer noopener" target="_blank">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {item.icon}
                  </svg>
                </a>
              ))}
            </div>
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
          <span>© {new Date().getFullYear()} Studio Booking. All rights reserved.</span>
          <span>Made for Mumbai's creative community.</span>
        </div>
      </div>
    </footer>
  );
}
