import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Button from '@/shared/components/Button';
import LinkButton from '@/shared/components/LinkButton';
import { ROLES } from '@/shared/constants';
import { useAuth } from '@/services/auth/context/AuthContext';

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
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <span className="navbar-mark">SB</span>
          Studio Booking
        </Link>

        <Button className="navbar-toggle" variant="ghost" size="sm" onClick={() => setMenuOpen((open) => !open)}>
          Menu
        </Button>

        <div className={menuOpen ? 'navbar-menu open' : 'navbar-menu'} onClick={closeMenu}>
          <nav className="navbar-links">
            <NavLink to="/studios" className={studiosLinkClass}>
              Find a space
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
