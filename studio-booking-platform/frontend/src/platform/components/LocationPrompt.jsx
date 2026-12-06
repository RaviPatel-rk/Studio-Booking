import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DISTRICTS, nearestDistrict } from '@/shared/constants';
import { useLocationPreference } from '@/shared/hooks/useLocationPreference';

/**
 * Asked once, on a visitor's first arrival: which belt are you shooting in?
 * Choosing one sets the default location used across the site. Dismissing it
 * counts as "all locations" and it never asks again.
 */
export default function LocationPrompt() {
  const { choose, asked, markAsked } = useLocationPreference();
  const [open, setOpen] = useState(!asked);
  const [locating, setLocating] = useState(false);
  const navigate = useNavigate();

  if (!open) return null;

  function finish(value, go) {
    choose(value);
    markAsked();
    setOpen(false);
    if (go && value) navigate(`/studios?cities=${encodeURIComponent(value)}`);
  }

  function detect() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = nearestDistrict(position.coords.latitude, position.coords.longitude);
        setLocating(false);
        finish(nearest?.value || '', false);
      },
      () => setLocating(false),
      { timeout: 8000 },
    );
  }

  return (
    <div className="lp-backdrop" role="dialog" aria-modal="true" aria-labelledby="lp-title">
      <div className="lp-card">
        <button type="button" className="lp-close" aria-label="Close" onClick={() => finish('', false)}>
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
            <button key={district.value} type="button" className="lp-tile" onClick={() => finish(district.value, true)}>
              <img src={district.image} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <span className="lp-tile-name">{district.label}</span>
            </button>
          ))}
        </div>

        <button type="button" className="lp-skip" onClick={() => finish('', false)}>
          Show me everything
        </button>
      </div>
    </div>
  );
}
