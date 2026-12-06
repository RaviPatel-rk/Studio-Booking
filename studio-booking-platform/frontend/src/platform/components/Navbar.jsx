import { useCallback, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Button from '@/shared/components/Button';
import LinkButton from '@/shared/components/LinkButton';
import LocationPicker from '@/shared/components/LocationPicker';
import { DISTRICTS, ROLES } from '@/shared/constants';
import { useClickOutside } from '@/shared/hooks/useClickOutside';
import { useLocationPreference } from '@/shared/hooks/useLocationPreference';
import { useAuth } from '@/services/auth/context/AuthContext';
import NotificationBell from '@/services/booking/components/NotificationBell';

/** Always-visible belt selector, the way travel and ticketing sites in India do it. */
function LocationControl() {
  const { belt, choose, markAsked } = useLocationPreference();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(open, close);
  const navigate = useNavigate();
  const location = useLocation();

  const label = DISTRICTS.find((d) => d.value === belt)?.label || 'All locations';

  /*
   * Picking a belt sets the site-wide default and leaves you where you are.
   * It used to push you to /studios, which meant choosing a locality from the
   * home page threw you off it, and the thing you were reading was gone.
   *
   * The one exception is the search page itself, which filters off its own
   * query string rather than off this preference, so it needs the new belt
   * written into the URL or it would carry on showing the old one.
   */
  function pick(value) {
    // One belt at a time here: this is the site-wide default, not a filter set.
    // Passing the belt that is already set is therefore how Clear works too.
    const next = value === belt ? '' : value;
    choose(next);
    markAsked();
    close();
    if (!location.pathname.startsWith('/studios')) return;
    const params = new URLSearchParams(location.search);
    if (next) params.set('cities', next);
    else params.delete('cities');
    const query = params.toString();
    navigate(query ? `/studios?${query}` : '/studios', { replace: true });
  }

  return (
    <div className="navbar-loc" ref={ref}>
      <button type="button" className="navbar-loc-btn" onClick={() => setOpen((o) => !o)}>
        <span className="navbar-loc-pin" aria-hidden="true">
          ◎
        </span>
        <span className="navbar-loc-text">{label}</span>
        <span className="navbar-loc-caret" aria-hidden="true">
          ▾
        </span>
      </button>
      {open && (
        <div className="sb-pop" style={{ top: 'calc(100% + 10px)' }}>
          <LocationPicker
            selected={belt ? [belt] : []}
            onToggle={pick}
            onClear={() => pick(belt)}
            onDone={close}
          />
        </div>
      )}
    </div>
  );
}

/** Top bar. What it shows depends on whether the visitor is logged in and which roles they have. */
export default function Navbar() {
  const { user, isLoggedIn, hasRole, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) => (isActive ? 'navbar-link active' : 'navbar-link');
  const studiosLinkClass = ({ isActive }) =>
    isActive || location.pathname.startsWith('/studios') ? 'navbar-link active' : 'navbar-link';
  const closeMenu = () => setMenuOpen(false);

  async function handleLogout() {
    await logout();
    closeMenu();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* The wordmark is a separate span so narrow screens can drop it and
            keep the mark, the belt picker and the menu button on one row. */}
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <span className="navbar-mark">SB</span>
          <span className="navbar-wordmark">Studio Booking</span>
        </Link>

        <LocationControl />

        <Button className="navbar-toggle" variant="ghost" size="sm" onClick={() => setMenuOpen((open) => !open)}>
          Menu
        </Button>

        <div className={menuOpen ? 'navbar-menu open' : 'navbar-menu'} onClick={closeMenu}>
          <nav className="navbar-links">
            <NavLink to="/studios" className={studiosLinkClass}>
              Find a space
            </NavLink>
            <NavLink to="/live-location" className={linkClass}>
              Live location
            </NavLink>
            <NavLink to="/add-ons" className={linkClass}>
              Add-ons
            </NavLink>
            <NavLink to="/list-your-studio" className={linkClass}>
              List your space
            </NavLink>
            {isLoggedIn && (
              <NavLink to="/account/bookings" className={linkClass}>
                My bookings
              </NavLink>
            )}
            {hasRole(ROLES.OWNER) && (
              <NavLink to="/owner/dashboard" className={linkClass}>
                Owner dashboard
              </NavLink>
            )}
            {hasRole(ROLES.ADMIN) && (
              <NavLink to="/admin/dashboard" className={linkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="navbar-actions">
            {/* With the account controls, so it is right-aligned on desktop and
                appears with them in the opened menu on mobile. Owners only. */}
            <NotificationBell enabled={isLoggedIn && hasRole(ROLES.OWNER)} />
            {isLoggedIn ? (
              <>
                <Link to="/account/profile" className="navbar-user">
                  {user.name}
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <LinkButton to="/login" variant="outline" size="sm">
                  Log in
                </LinkButton>
                <LinkButton to="/register" size="sm">
                  Sign up
                </LinkButton>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
