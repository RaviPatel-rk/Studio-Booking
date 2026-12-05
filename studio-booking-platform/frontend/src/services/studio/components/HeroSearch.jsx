import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker, { formatDateLabel } from '@/shared/components/DatePicker';
import LocationPicker from '@/shared/components/LocationPicker';
import { DISTRICTS, DURATION_PRESETS, SHOOT_TYPES } from '@/shared/constants';
import { useClickOutside } from '@/shared/hooks/useClickOutside';

function districtSummary(values) {
  if (values.length === 0) return '';
  const first = DISTRICTS.find((d) => d.value === values[0])?.label ?? values[0];
  return values.length === 1 ? first : `${first} +${values.length - 1}`;
}

/** One segment of the bar: a label, the current value, and a dropdown. */
function Segment({ id, label, value, placeholder, open, onOpen, children, align = 'left' }) {
  const close = useCallback(() => onOpen(null), [onOpen]);
  const ref = useClickOutside(open, close);

  return (
    <div className={open ? 'sb-seg is-open' : 'sb-seg'} ref={ref}>
      <button type="button" className="sb-seg-btn" onClick={() => onOpen(open ? null : id)}>
        <span className="sb-seg-label">{label}</span>
        <span className={value ? 'sb-seg-value' : 'sb-seg-value is-empty'}>{value || placeholder}</span>
      </button>
      {open && <div className={align === 'right' ? 'sb-pop sb-pop-right' : 'sb-pop'}>{children}</div>}
    </div>
  );
}

/**
 * The four-part search on the landing page: what, where, when, how long.
 * Submitting sends everything to /studios as query parameters so a search can
 * be linked and shared.
 */
export default function HeroSearch() {
  const navigate = useNavigate();
  const [shoot, setShoot] = useState('');
  const [cities, setCities] = useState([]);
  const [date, setDate] = useState('');
  const [hours, setHours] = useState('');
  const [open, setOpen] = useState(null);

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

  return (
    <form className="sb" onSubmit={submit}>
      <Segment
        id="shoot"
        label="What are you shooting"
        value={shootLabel}
        placeholder="Any shoot type"
        open={open === 'shoot'}
        onOpen={setOpen}
      >
        <div className="sb-list">
          {SHOOT_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              className={type.value === shoot ? 'sb-opt is-selected' : 'sb-opt'}
              onClick={() => {
                setShoot(type.value === shoot ? '' : type.value);
                setOpen(null);
              }}
            >
              <span className="sb-opt-text">
                {type.label}
                <span className="sb-opt-sub">{type.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </Segment>

      <Segment
        id="where"
        label="Where"
        value={districtSummary(cities)}
        placeholder="All locations"
        open={open === 'where'}
        onOpen={setOpen}
      >
        <LocationPicker
          selected={cities}
          onToggle={toggleCity}
          onClear={() => setCities([])}
          onDone={() => setOpen(null)}
        />
      </Segment>

      <Segment
        id="when"
        label="When"
        value={formatDateLabel(date)}
        placeholder="Add date"
        open={open === 'when'}
        onOpen={setOpen}
      >
        <DatePicker
          value={date}
          onChange={(next) => {
            setDate(next);
            if (next) setOpen(null);
          }}
        />
      </Segment>

      <Segment
        id="hours"
        label="How long"
        value={hours ? `${hours} hours` : ''}
        placeholder="Any length"
        open={open === 'hours'}
        onOpen={setOpen}
        align="right"
      >
        <div className="sb-list">
          {DURATION_PRESETS.map((count) => (
            <button
              key={count}
              type="button"
              className={String(count) === hours ? 'sb-opt is-selected' : 'sb-opt'}
              onClick={() => {
                setHours(String(count) === hours ? '' : String(count));
                setOpen(null);
              }}
            >
              <span className="sb-opt-text">{count} hours</span>
            </button>
          ))}
        </div>
      </Segment>

      <button type="submit" className="sb-submit" aria-label="Search spaces">
        <svg className="sb-submit-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.6-3.6" />
        </svg>
        <span className="sb-submit-text">Search</span>
      </button>
    </form>
  );
}
