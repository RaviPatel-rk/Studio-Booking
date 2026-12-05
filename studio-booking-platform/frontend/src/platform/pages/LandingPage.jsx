import { Link } from 'react-router-dom';
import HeroSearch from '@/services/studio/components/HeroSearch';
import StudioCard from '@/services/studio/components/StudioCard';
import { publicStudioApi } from '@/services/studio/api/publicStudioApi';
import DataState from '@/shared/components/DataState';
import LinkButton from '@/shared/components/LinkButton';
import { DISTRICTS, SHOOT_TYPES, SPACE_TYPES } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';

const TICKER_ITEMS = [
  'Mumbai · Thane · Navi Mumbai',
  'Lonavala · Karjat · Alibaug',
  'Transparent hourly rates',
  'Instant slot confirmation',
  'No brokerage, no site-visit fees',
  'Verified listings only',
];

/** Route: / - the public front door. */
export default function LandingPage() {
  const { data, loading, error } = useFetch(() => publicStudioApi.search({ sort: 'newest', page: 0, size: 6 }), []);
  const studios = data?.content ?? [];

  return (
    <>
      {/* Hero ------------------------------------------------------------- */}
      <section className="hero full-bleed">
        <div className="hero-media" />
        <div className="container hero-inner">
          <span className="hero-eyebrow">
            <span className="dot" />
            Now live across Mumbai &amp; the shoot belt
          </span>

          <h1 className="hero-title display">
            Find the room before you find the <em>crew.</em>
          </h1>
          <p className="hero-sub">
            Studios, bungalows, cafes and warehouses that are actually free on your shoot date, with the hourly rate
            on screen before you call anyone.
          </p>

          <HeroSearch />

          <div className="trust-strip">
            <span className="trust-item">
              <span className="trust-tick">✓</span> Rates shown upfront
            </span>
            <span className="trust-item">
              <span className="trust-tick">✓</span> Slot held while you pay
            </span>
            <span className="trust-item">
              <span className="trust-tick">✓</span> Owner-verified listings
            </span>
          </div>
        </div>
      </section>

      {/* Credential ticker ------------------------------------------------ */}
      <div className="ticker full-bleed" aria-hidden="true">
        <div className="ticker-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, index) => (
            <span className="ticker-item" key={`${item}-${index}`}>
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Shoot types (lead section: most people arrive knowing the job) ----- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Browse by shoot</h2>
            <p>Spaces already set up for the kind of work you do.</p>
          </div>
          <Link to="/studios" className="section-link">
            See all spaces →
          </Link>
        </div>

        <div className="shoot-grid">
          {SHOOT_TYPES.map((type) => (
            <Link key={type.value} to={`/studios?shoot=${type.value}`} className="shoot-card">
              <img src={type.image} alt="" loading="lazy" />
              <div className="shoot-card-body">
                <div className="shoot-card-name">{type.label}</div>
                <div className="shoot-card-sub">{type.blurb}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Districts -------------------------------------------------------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Prime locations</h2>
            <p>The belts most Mumbai productions shoot in. Pick more than one if your recce is still open.</p>
          </div>
          <Link to="/studios" className="section-link">
            See all spaces →
          </Link>
        </div>

        <div className="tile-grid tile-grid-districts">
          {DISTRICTS.map((district, index) => (
            <Link
              key={district.value}
              to={`/studios?cities=${encodeURIComponent(district.value)}`}
              className="tile"
              style={{
                backgroundImage: `linear-gradient(${146 + index * 9}deg, var(--brand-${index % 2 ? '700' : '800'}) 0%, var(--brand-950) 100%)`,
              }}
            >
              {index < 2 && <span className="tile-flag">Most booked</span>}
              <div className="tile-body">
                <div className="tile-name">{district.label}</div>
                <div className="tile-meta">{district.blurb}</div>
              </div>
              <span className="tile-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Space type split -------------------------------------------------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Studios and live locations</h2>
            <p>A fixed setup you walk into, or a real place you dress up. Both bookable by the hour.</p>
          </div>
        </div>
        <div className="shoot-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {SPACE_TYPES.map((type) => (
            <Link key={type.value} to={`/studios?space=${type.value}`} className="shoot-card" style={{ aspectRatio: '21 / 9' }}>
              <img src={type.image} alt="" loading="lazy" />
              <div className="shoot-card-body">
                <div className="shoot-card-name">{type.label}</div>
                <div className="shoot-card-sub">{type.blurb}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Live listings ------------------------------------------------------ */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Newly listed</h2>
            <p>The latest spaces approved on the platform.</p>
          </div>
          <Link to="/studios" className="section-link">
            Browse everything →
          </Link>
        </div>

        <DataState loading={loading} error={error}>
          {studios.length === 0 ? (
            <div className="empty-state">
              <h3>No spaces listed yet</h3>
              <p>Once owners publish and an admin approves them, they appear here.</p>
              <LinkButton to="/list-your-studio" variant="outline">
                List the first space
              </LinkButton>
            </div>
          ) : (
            <div className="studio-grid">
              {studios.map((studio) => (
                <StudioCard key={studio.id} studio={studio} />
              ))}
            </div>
          )}
        </DataState>
      </section>

      {/* How it works -------------------------------------------------------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Booked in three clicks</h2>
            <p>No enquiry forms, no waiting two days for a quote.</p>
          </div>
        </div>
        <div className="steps">
          <div className="step">
            <div className="step-num" />
            <h3>Pick your slot</h3>
            <p>Open a space, choose the date and how long you need. Only free slots are shown, priced to the minute.</p>
          </div>
          <div className="step">
            <div className="step-num" />
            <h3>We hold it for you</h3>
            <p>The slot is locked the moment you choose it, so nobody books it while you are paying.</p>
          </div>
          <div className="step">
            <div className="step-num" />
            <h3>Pay and shoot</h3>
            <p>Confirm payment and the booking is done. Call sheet details reach the owner straight away.</p>
          </div>
        </div>
      </section>

      {/* Owner CTA ----------------------------------------------------------- */}
      <section className="section">
        <div className="cta-band">
          <div>
            <h2>Own a space that shoots well?</h2>
            <p>
              List it free, set your own hourly rate and block the dates you need. You stay in control of who shoots
              and when.
            </p>
            <div className="row mt-5">
              <LinkButton to="/list-your-studio" size="lg">
                List your space
              </LinkButton>
            </div>
          </div>
          <div className="cta-stats">
            <div className="cta-stat">
              <div className="cta-stat-value">Free</div>
              <div className="cta-stat-label">To list, always</div>
            </div>
            <div className="cta-stat">
              <div className="cta-stat-value">5 min</div>
              <div className="cta-stat-label">To publish a space</div>
            </div>
            <div className="cta-stat">
              <div className="cta-stat-value">Hourly</div>
              <div className="cta-stat-label">Your rate, your rules</div>
            </div>
            <div className="cta-stat">
              <div className="cta-stat-value">You</div>
              <div className="cta-stat-label">Approve every booking window</div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
