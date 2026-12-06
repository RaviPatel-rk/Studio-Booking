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
      },
      () => {
        setLocating(false);
        setLocateError('Could not read your location. Pick a belt below instead.');
      },
      { timeout: 8000 },
    );
  }

  // No search box: there are only seven belts, and the panel has to stay short
  // enough to sit inside the hero rather than spilling onto the page below.
  //
  // Photo tiles, not plain chips. A row of text pills carried no sense of what
  // Karjat or Alibaug actually look like, which is most of what someone is
  // choosing between. The blurb stays on `title` rather than going under the
  // name: at the width a tile gets here every one of them truncated to
  // "Andheri, Goregaon...", and the full text is already on the Prime
  // locations cards further down the page.
  //
  // Mumbai spans two columns so the seven belts fill two rows of four exactly,
  // with no ragged hole in the last row, and it reads as the lead belt that it
  // is. Same trick as the district tiles on the landing page.
  return (
    <div className="locate">
      <button type="button" className="locate-me" onClick={useMyLocation} disabled={locating}>
        <span className="locate-me-icon" aria-hidden="true">
          ◎
        </span>
        {locating ? 'Finding you…' : 'Use my current location'}
      </button>
      {locateError && <p className="locate-error">{locateError}</p>}

      <div className="locate-head">
        <span className="locate-title">Shoot belts</span>
        {selected.length > 0 && (
          <button type="button" className="locate-clear" onClick={onClear}>
            Clear {selected.length}
          </button>
        )}
      </div>

      <div className="locate-tiles">
        {DISTRICTS.map((district) => {
          const active = selected.includes(district.value);
          return (
            <button
              key={district.value}
              type="button"
              aria-pressed={active}
              title={district.blurb}
              className={active ? 'loc-tile is-active' : 'loc-tile'}
              onClick={() => onToggle(district.value)}
            >
              {district.image && (
                // Dropped from the DOM if the file is missing rather than left
                // as a broken image: the tile's own green then shows through
                // and the name stays readable.
                <img
                  src={district.image}
                  alt=""
                  loading="lazy"
                  onError={(event) => event.currentTarget.remove()}
                />
              )}
              <span className="loc-tile-name">{district.label}</span>
              {active && (
                <span className="loc-tile-tick" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop closes on click-outside, so this only shows in the mobile
          bottom sheet, where there is nothing obvious to click past. */}
      <div className="locate-foot">
        <button type="button" className="btn btn-primary btn-sm btn-block" onClick={onDone}>
          Show spaces
        </button>
      </div>
    </div>
  );
}
