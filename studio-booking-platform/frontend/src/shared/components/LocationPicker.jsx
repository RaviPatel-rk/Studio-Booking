import { useState } from 'react';
import { DISTRICTS, nearestDistrict } from '@/shared/constants';

/**
 * Panel for choosing one or more shoot belts. "Use my current location" reads
 * the browser's position and selects the nearest listed belt.
 *
 * Note this picks the closest *district*, not the closest studio: studio-service
 * stores no coordinates, so true distance ranking needs a backend change.
 */
export default function LocationPicker({ selected, onToggle, onClear, onDone }) {
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState('');

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocateError('This browser cannot share a location.');
      return;
    }
    setLocating(true);
    setLocateError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nearest = nearestDistrict(position.coords.latitude, position.coords.longitude);
        setLocating(false);
        if (!nearest) return;
        if (!selected.includes(nearest.value)) onToggle(nearest.value);
        setQuery('');
      },
      () => {
        setLocating(false);
        setLocateError('Could not read your location. Pick a belt below instead.');
      },
      { timeout: 8000 },
    );
  }

  const shown = DISTRICTS.filter(
    (district) =>
      !query ||
      district.label.toLowerCase().includes(query.toLowerCase()) ||
      district.blurb.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="locate">
      <input
        className="input locate-search"
        placeholder="Search a belt or neighbourhood"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Search locations"
      />

      <button type="button" className="locate-me" onClick={useMyLocation} disabled={locating}>
        <span className="locate-me-icon" aria-hidden="true">
          ◎
        </span>
        {locating ? 'Finding you…' : 'Use my current location'}
      </button>
      {locateError && <p className="locate-error">{locateError}</p>}

      <div className="locate-title">Shoot belts</div>
      <div className="locate-grid">
        {shown.map((district) => {
          const active = selected.includes(district.value);
          return (
            <button
              key={district.value}
              type="button"
              className={active ? 'locate-tile is-active' : 'locate-tile'}
              onClick={() => onToggle(district.value)}
            >
              <span className="locate-tile-name">{district.label}</span>
              <span className="locate-tile-sub">{district.blurb}</span>
              {active && (
                <span className="locate-tick" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          );
        })}
        {shown.length === 0 && <p className="text-muted" style={{ gridColumn: '1 / -1', margin: 0 }}>Nothing matches that.</p>}
      </div>

      <div className="picker-foot">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
          Clear
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
