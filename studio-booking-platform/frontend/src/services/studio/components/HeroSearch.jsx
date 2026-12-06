import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker, { formatDateLabel } from '@/shared/components/DatePicker';
import LocationPicker from '@/shared/components/LocationPicker';
import { DISTRICTS, DURATION_PRESETS, SHOOT_TYPES } from '@/shared/constants';
import { useClickOutside } from '@/shared/hooks/useClickOutside';
import { useLocationPreference } from '@/shared/hooks/useLocationPreference';

function districtSummary(values) {
  if (values.length === 0) return '';
  const first = DISTRICTS.find((d) => d.value === values[0])?.label ?? values[0];
  return values.length === 1 ? first : `${first} +${values.length - 1}`;
}

/** Line icons, one per field, drawn on a 24 grid. */
const FIELD_ICONS = {
  shoot: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="m3 10 18 0M8 6 6.5 3M13 6l-1.5-3" /></>,
  where: <><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
  when: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  hours: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
};

/**
 * One field of the bar: a rule, a label, then an icon, the current value and a
 * chevron. `shortLabel` is swapped in on narrow screens by CSS, because "What
 * are you shooting?" runs past its own field once the bar becomes a 2x2 grid.
 */
function Segment({ id, label, shortLabel, value, placeholder, shortPlaceholder, open, onOpen }) {
  return (
    <div className={open ? 'sb-seg is-open' : 'sb-seg'} data-seg={id}>
      <button type="button" className="sb-seg-btn" onClick={() => onOpen(open ? null : id)}>
        <span className="sb-seg-label">
          <span className="sb-seg-rule" aria-hidden="true" />
          <span className="sb-seg-label-full">{label}</span>
          <span className="sb-seg-label-short">{shortLabel || label}</span>
        </span>
        <span className="sb-seg-row">
          <svg className="sb-seg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {FIELD_ICONS[id]}
          </svg>
          <span className={value ? 'sb-seg-value' : 'sb-seg-value is-empty'}>
            {value || (
              <>
                <span className="sb-seg-ph-full">{placeholder}</span>
                <span className="sb-seg-ph-short">{shortPlaceholder || placeholder}</span>
              </>
            )}
          </span>
          <span className="sb-seg-caret" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </span>
      </button>
    </div>
  );
}

/**
 * The four-part search on the landing page: what, where, when, how long.
 * Submitting sends everything to /studios as query parameters so a search can
 * be linked and shared.
 *
 * The open panel is rendered once here rather than inside each segment, which
 * means one click-outside listener for the whole bar. It is then positioned
 * against the segment you clicked: see placing the panel, below.
 */
export default function HeroSearch() {
  const navigate = useNavigate();
  // Opens on the belt the visitor has chosen, so the bar agrees with the
  // navbar and with the listings the page is already filtered to. Without this
  // the Where field read "Select location" next to a page that plainly was
  // filtered, and searching from it silently widened the search back out.
  const { belt } = useLocationPreference();
  const [shoot, setShoot] = useState('');
  const [cities, setCities] = useState(() => (belt ? [belt] : []));
  const [date, setDate] = useState('');
  const [hours, setHours] = useState('');
  const [open, setOpen] = useState(null);

  // Changing the belt in the navbar re-seeds the field. It does overwrite a
  // multi-belt selection made here, which is the right way round: the navbar
  // control is the site-wide location and this bar is one search.
  useEffect(() => {
    setCities(belt ? [belt] : []);
  }, [belt]);

  const close = useCallback(() => setOpen(null), []);
  const barRef = useClickOutside(open !== null, close);

  /*
   * Docking: once the bar has scrolled up under the navbar it is re-pinned
   * there, shorter, so the main thing people came to do stays reachable down
   * the page.
   *
   * A sentinel plus IntersectionObserver rather than a scroll listener, so the
   * browser does the work off the main thread and nothing runs per frame. The
   * sentinel sits where the bar does; the top margin is pulled in by the
   * navbar's height so the swap happens as the bar meets it rather than as it
   * leaves the screen entirely.
   *
   * Only above 920px. Below that the bar is a 2x2 grid, and pinning something
   * that tall would cost most of a phone's screen.
   */
  const dockRef = useRef(null);
  const [docked, setDocked] = useState(false);
  const [restHeight, setRestHeight] = useState(0);

  useEffect(() => {
    const sentinel = dockRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return undefined;

    const wide = window.matchMedia('(min-width: 921px)');
    const navbar = Number.parseInt(getComputedStyle(document.documentElement).getPropertyValue('--navbar-h'), 10) || 71;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!wide.matches) return setDocked(false);
        // Remember how tall the bar sits at rest, so the spacer that replaces
        // it is exactly its size and the hero does not jump on the swap.
        const bar = barRef.current;
        if (bar && !docked) setRestHeight(bar.offsetHeight);
        setDocked(!entry.isIntersecting);
      },
      { rootMargin: `-${navbar + 10}px 0px 0px 0px`, threshold: 0 },
    );
    observer.observe(sentinel);

    const undock = () => { if (!wide.matches) setDocked(false); };
    wide.addEventListener('change', undock);
    return () => {
      observer.disconnect();
      wide.removeEventListener('change', undock);
    };
  }, [barRef, docked]);
  const popRef = useRef(null);
  const [popLeft, setPopLeft] = useState(null);
  const [caret, setCaret] = useState(null);

  /*
   * Placing the panel: it opens centred on the field you clicked, not on the
   * bar and not hanging off that field's left edge.
   *
   * This cannot be pure CSS. `left: 50%; translateX(-50%)` on the segment does
   * centre it, but the shoot panel is 610px against a ~210px field, so centred
   * on the first field it starts 34px off the left of the screen. So the
   * centred position is worked out here and then clamped to the bar, which
   * keeps the panel under the field it belongs to while never letting it
   * escape. Runs in a layout effect so it is placed before the browser paints.
   */
  useLayoutEffect(() => {
    if (!open) {
      setPopLeft(null);
      setCaret(null);
      return undefined;
    }

    function place() {
      const bar = barRef.current;
      const pop = popRef.current;
      if (!bar || !pop) return;
      // Below 920px the panel is a full-width bottom sheet, and an inline
      // left would fight the `left: 0; right: 0` that makes it one.
      if (window.matchMedia('(max-width: 920px)').matches) {
        setPopLeft(null);
        setCaret(null);
        return;
      }
      const segment = bar.querySelector(`[data-seg="${open}"]`);
      if (!segment) return;
      const barBox = bar.getBoundingClientRect();
      const segBox = segment.getBoundingClientRect();
      const width = pop.offsetWidth;
      const segCentre = segBox.left + segBox.width / 2 - barBox.left;
      const furthestRight = Math.max(0, barBox.width - width);
      const left = Math.round(Math.min(Math.max(segCentre - width / 2, 0), furthestRight));
      setPopLeft(left);
      // The caret tracks the field even when the panel itself had to be
      // clamped, so a clamped panel still points at what opened it.
      setCaret(Math.round(Math.min(Math.max(segCentre - left, 18), width - 18)));
    }

    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, barRef]);

  function toggleCity(value) {
    setCities((current) => (current.includes(value) ? current.filter((c) => c !== value) : [...current, value]));
  }

  function submit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (shoot) params.set('shoot', shoot);
    if (cities.length > 0) params.set('cities', cities.join(','));
    if (date) params.set('date', date);
    if (hours) params.set('hours', hours);
    navigate(`/studios?${params.toString()}`);
  }

  const shootLabel = SHOOT_TYPES.find((type) => type.value === shoot)?.label ?? '';
  const barClass = ['sb', open && 'is-active', docked && 'is-docked'].filter(Boolean).join(' ');

  return (
    <>
      {/* Dims the page while a panel is open, so an overlapping dropdown reads
          as deliberate instead of sitting messily on top of the content. */}
      {open && <div className="sb-scrim" onClick={close} aria-hidden="true" />}

      {/* Holds the bar's place in the hero while it is pinned to the navbar. */}
      <div
        className="sb-dock"
        ref={dockRef}
        style={docked && restHeight ? { height: restHeight } : undefined}
      >
        <form className={barClass} ref={barRef} onSubmit={submit}>
        <Segment
          id="shoot"
          label="What are you shooting?"
          shortLabel="Shoot type"
          value={shootLabel}
          placeholder="Select category"
          shortPlaceholder="Category"
          open={open === 'shoot'}
          onOpen={setOpen}
        />
        <Segment
          id="where"
          label="Where?"
          value={districtSummary(cities)}
          placeholder="Select location"
          shortPlaceholder="Location"
          open={open === 'where'}
          onOpen={setOpen}
        />
        <Segment
          id="when"
          label="When?"
          value={formatDateLabel(date)}
          placeholder="Select date"
          shortPlaceholder="Date"
          open={open === 'when'}
          onOpen={setOpen}
        />
        <Segment
          id="hours"
          label="How long?"
          value={hours ? `${hours} ${Number(hours) === 1 ? 'hour' : 'hours'}` : ''}
          placeholder="Select duration"
          shortPlaceholder="Duration"
          open={open === 'hours'}
          onOpen={setOpen}
        />

        <button type="submit" className="sb-submit" aria-label="Search spaces">
          <svg className="sb-submit-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.6-3.6" />
          </svg>
          <span className="sb-submit-text">Search</span>
        </button>

        {open && (
          <div
            className="sb-pop"
            ref={popRef}
            style={popLeft === null ? undefined : { left: popLeft, '--sb-caret': `${caret}px` }}
          >
            {open === 'shoot' && (
              /* Three columns: twelve shoot types in one tall list would run off the hero. */
              <div className="sb-list sb-list-split">
                {SHOOT_TYPES.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    className={type.value === shoot ? 'sb-opt is-selected' : 'sb-opt'}
                    onClick={() => {
                      setShoot(type.value === shoot ? '' : type.value);
                      close();
                    }}
                  >
                    <span className="sb-opt-text">
                      {type.label}
                      <span className="sb-opt-sub">{type.blurb}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {open === 'where' && (
              <LocationPicker
                selected={cities}
                onToggle={toggleCity}
                onClear={() => setCities([])}
                onDone={close}
              />
            )}

            {open === 'when' && (
              <DatePicker
                value={date}
                onChange={(next) => {
                  setDate(next);
                  if (next) close();
                }}
              />
            )}

            {open === 'hours' && (
              <div className="sb-hours">
                <div className="sb-hours-row">
                  {DURATION_PRESETS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      className={String(count) === hours ? 'chip is-active' : 'chip'}
                      onClick={() => {
                        setHours(String(count) === hours ? '' : String(count));
                        close();
                      }}
                    >
                      {count} hrs
                    </button>
                  ))}
                </div>

                <label className="sb-hours-custom">
                  <span className="field-label">Or type your own</span>
                  <span className="sb-hours-input">
                    <input
                      type="number"
                      className="input"
                      min={1}
                      max={24}
                      placeholder="e.g. 6"
                      value={DURATION_PRESETS.includes(Number(hours)) ? '' : hours}
                      onChange={(event) => {
                        const raw = event.target.value;
                        if (raw === '') return setHours('');
                        // Keep it inside a day so the value stays bookable.
                        setHours(String(Math.max(1, Math.min(24, Number(raw)))));
                      }}
                    />
                    <span className="sb-hours-unit">hours</span>
                  </span>
                </label>
              </div>
            )}
          </div>
        )}
        </form>
      </div>
    </>
  );
}
