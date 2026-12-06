import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DISTRICTS, nearestDistrict } from '@/shared/constants';
import { useLocationPreference } from '@/shared/hooks/useLocationPreference';

/**
 * Pages where asking "which belt?" makes no sense: enquiry forms source a place
 * to order, auth pages are mid-task, and the dashboards are for work, not browsing.
 * Staying mounted, the prompt still appears the moment the visitor lands on a page
 * that is about browsing (home, search, a studio), as long as they have not answered.
 */
const SUPPRESS_PREFIXES = [
  '/live-location',
  '/add-ons',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/owner',
  '/admin',
  '/account',
];

/**
 * Asked once, on a visitor's first arrival: which belt are you shooting in?
 * Choosing one sets the default location used across the site. Dismissing it
 * counts as "all locations" and it never asks again.
 */
export default function LocationPrompt() {
  const { choose, asked, markAsked } = useLocationPreference();
  const [open, setOpen] = useState(!asked);
  const [locating, setLocating] = useState(false);
  const { pathname } = useLocation();

  const suppressed = SUPPRESS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!open || suppressed) return null;

  /*
   * Choosing a belt sets it and closes. It used to navigate to /studios, so a
   * first-time visitor who picked Lonavala never saw the home page at all:
   * the prompt opens on top of it, and answering it took them somewhere else.
   * The pages read the preference themselves, so there is nowhere to go.
   */
  function finish(value) {
    choose(value);
    markAsked();
    setOpen(false);
  }

  function detect() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = nearestDistrict(position.coords.latitude, position.coords.longitude);
        setLocating(false);
        finish(nearest?.value || '');
      },
      () => setLocating(false),
      { timeout: 8000 },
    );
  }

  return (
    <div className="lp-backdrop" role="dialog" aria-modal="true" aria-labelledby="lp-title">
      <div className="lp-card">
        <button type="button" className="lp-close" aria-label="Close" onClick={() => finish('')}>
          ✕
        </button>

        <h2 className="lp-title" id="lp-title">
          Where are you shooting?
        </h2>
        <p className="lp-sub">Pick a belt and we will open on spaces near you. You can change it any time.</p>

        <button type="button" className="lp-detect" onClick={detect} disabled={locating}>
          <span aria-hidden="true">◎</span>
          {locating ? 'Finding you…' : 'Detect my location'}
        </button>

        <div className="lp-label">Popular belts</div>
        <div className="lp-grid">
          {DISTRICTS.map((district) => (
            <button key={district.value} type="button" className="lp-tile" onClick={() => finish(district.value)}>
              <img src={district.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <span className="lp-tile-name">{district.label}</span>
            </button>
          ))}
        </div>

        <button type="button" className="lp-skip" onClick={() => finish('')}>
          Show me everything
        </button>
      </div>
    </div>
  );
}
