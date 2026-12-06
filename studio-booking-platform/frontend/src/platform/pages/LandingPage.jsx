import { Link } from 'react-router-dom';
import HeroSearch from '@/services/studio/components/HeroSearch';
import ShootCard from '@/services/studio/components/ShootCard';
import StudioCard from '@/services/studio/components/StudioCard';
import { publicStudioApi } from '@/services/studio/api/publicStudioApi';
import DataState from '@/shared/components/DataState';
import LinkButton from '@/shared/components/LinkButton';
import { DISTRICTS, SHOOT_TYPES } from '@/shared/constants';
import Button from '@/shared/components/Button';
import { formatPrice } from '@/shared/utils/format';
import { useCountUp } from '@/shared/hooks/useCountUp';
import { useFetch } from '@/shared/hooks/useFetch';
import { useLocationPreference } from '@/shared/hooks/useLocationPreference';
import { useSeo } from '@/shared/hooks/useSeo';

/** Hides a tile image that has no file behind it, leaving the gradient. */
function hideBrokenImage(event) {
  event.currentTarget.style.display = 'none';
}

/**
 * A figure in the stat band, counting up once the number is known.
 *
 * The count is hidden from assistive technology and the settled figure is
 * exposed beside it: a screen reader announcing every frame of a count would
 * be unusable, and the number is the point, not the motion.
 */
function StatCount({ value, loading }) {
  const counted = useCountUp(loading ? null : value);
  if (counted === null) return <span className="hero-stat-value">...</span>;
  return (
    <span className="hero-stat-value">
      <span aria-hidden="true">{counted}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

/** The three steps between opening a listing and holding a booking. */
const FLOW = [
  {
    title: 'Search',
    sub: 'Find the right space',
    icon: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></>,
  },
  {
    title: 'Check availability',
    sub: 'See real time slots',
    icon: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  },
  {
    title: 'Book instantly',
    sub: 'Confirm in minutes',
    icon: <><rect x="2.5" y="5.5" width="19" height="13" rx="2.5" /><path d="M2.5 10h19M6 14.5h4" /></>,
  },
];

/** Route: / - the public front door. */
export default function LandingPage() {
  // One call covers both the stat strip and the listing rail.
  const { data, loading, error } = useFetch(() => publicStudioApi.search({ sort: 'newest', page: 0, size: 50 }), []);
  const all = data?.content ?? [];
  const belts = new Set(all.map((s) => s.city).filter(Boolean)).size;

  // The locality the visitor chose, in the navbar or in the first-visit
  // prompt. The page used to read this nowhere, which is why picking a belt
  // and coming back here showed every space again as though nothing had been
  // chosen. Filtering happens on the rows already fetched rather than by
  // asking the server again: this one call is the whole catalogue up to 50
  // rows, so a second round trip would buy nothing.
  const { belt, choose } = useLocationPreference();
  const beltLabel = DISTRICTS.find((district) => district.value === belt)?.label ?? '';
  const inBelt = belt ? all.filter((studio) => studio.city === belt) : all;
  const studios = inBelt.slice(0, 4);

  // The cheapest hour anyone can actually book right now, read off the listings
  // rather than written into the page, so it cannot drift away from the truth
  // as hosts change their rates. Zero and missing prices are dropped: a listing
  // with no rate set would otherwise report the floor as free.
  const rates = all.map((studio) => studio.hourlyPrice).filter((rate) => Number(rate) > 0);
  const lowestRate = rates.length > 0 ? Math.min(...rates) : null;
  // Distinct categories across the live listings, which is the number of kinds
  // of work the catalogue can actually take today. Counting SHOOT_TYPES instead
  // would always say twelve, including the ones nothing is listed under.
  const shootTypes = new Set(all.flatMap((studio) => studio.categories ?? [])).size;

  // Per-district counts for the location tiles, but only when this one page of
  // results is the whole catalogue. Past that the numbers would be a count of
  // the first 50 rows rather than of the belt, which is worse than no number.
  const countsAreComplete = Boolean(data) && (data.totalElements ?? all.length) <= all.length;
  const spacesPerCity = all.reduce((acc, studio) => {
    if (studio.city) acc[studio.city] = (acc[studio.city] || 0) + 1;
    return acc;
  }, {});

  useSeo({
    title: 'Shoot locations and studios in Mumbai, Lonavala, Karjat and Alibaug',
    description:
      'Book film, photo, podcast and music studios plus real shoot locations across Mumbai, Thane, Navi Mumbai, Panvel, Lonavala, Karjat and Alibaug. Hourly rates shown upfront, slot held while you pay.',
    image: '/img/hero-studio.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Studio Booking',
      description: 'Shoot locations and studios across the Mumbai region, bookable by the hour.',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${window.location.origin}/studios?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  });

  return (
    <>
      {/* Hero ------------------------------------------------------------- */}
      <section className="hero full-bleed">
        <div className="hero-media" />
        <div className="container hero-inner">
          <span className="hero-rule" aria-hidden="true" />

          <h1 className="hero-title display">
            Find the room before you find the <em>crew.</em>
          </h1>
          <p className="hero-sub">
            Studios, bungalows, cafes and warehouses across Mumbai, booked by the hour.
          </p>

          <HeroSearch />
        </div>

        {/* The page colour sweeps back in across the foot of the hero and
            carries the two live counts. The hero's bottom padding is sized to
            clear the tallest open panel plus this block and its wave, so a
            dropdown never lands on it. The other two counts moved out: four of
            them under the bar was the row that kept colliding with the panels. */}
        <div className="hero-cut">
          {/* The photo and the page meet on this. Stretched to the width, so
              the curve stays long and shallow at every size. */}
          <svg className="hero-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M0,24 C 300,-16 520,2 840,54 C 1090,92 1272,114 1440,106 L1440,120 L0,120 Z" />
          </svg>
          {/* Four facts, spread the width of the band. Every one of them is
              read off the listings rather than written here, so none of them
              can go stale, and none of them is a claim the page cannot back.
              The price and the shoot-type count are held back until the fetch
              lands: a floor of zero or a count of none, shown for a moment and
              then corrected, is worse than a dash. */}
          <div className="hero-cut-inner page-inset">
            <div className="hero-stat">
              <StatCount value={all.length} loading={loading} />
              <span className="hero-stat-label">{all.length === 1 ? 'space live' : 'spaces live'}</span>
            </div>
            <div className="hero-stats-rule" />
            <div className="hero-stat">
              <StatCount value={belts || DISTRICTS.length} loading={loading} />
              {/* "localities", not "shoot belts": the belt wording is trade
                  shorthand that reads as jargon outside production. */}
              <span className="hero-stat-label">localities covered</span>
            </div>
            <div className="hero-stats-rule" />
            <div className="hero-stat">
              <span className="hero-stat-value">
                {loading || lowestRate === null ? '...' : formatPrice(lowestRate).replace('.00', '')}
              </span>
              <span className="hero-stat-label">lowest hourly rate</span>
            </div>
            <div className="hero-stats-rule" />
            <div className="hero-stat">
              <StatCount value={shootTypes} loading={loading || shootTypes === 0} />
              <span className="hero-stat-label">{shootTypes === 1 ? 'shoot type covered' : 'shoot types covered'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Shoot types (lead section: most people arrive knowing the job) ----- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Browse by shoot</h2>
            <p>Spaces already set up for the kind of work you do.</p>
          </div>
          <Link to="/studios" className="section-link">
            See all categories →
          </Link>
        </div>

        <div className="shoot-grid">
          {SHOOT_TYPES.map((type) => (
            <ShootCard key={type.value} type={type} />
          ))}
        </div>
      </section>

      {/* Districts -------------------------------------------------------- */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Popular locations</h2>
            <p>The belts most Mumbai productions shoot in.</p>
          </div>
          <Link to="/studios" className="section-link">
            View all locations →
          </Link>
        </div>

        <div className="tile-grid tile-grid-districts">
          {DISTRICTS.map((district, index) => (
            <Link
              key={district.value}
              to={`/studios?cities=${encodeURIComponent(district.value)}`}
              // These cards are a browse affordance, arrow and all, so they do
              // open the results. They also set the belt on the way, so the
              // locality you last looked at is the one the site stays on.
              onClick={() => choose(district.value)}
              className={district.value === belt ? 'tile is-active' : 'tile'}
              style={{ backgroundImage: `linear-gradient(${146 + index * 9}deg, var(--brand-800) 0%, var(--brand-950) 100%)` }}
            >
              <img src={district.image} alt={`${district.label} shoot locations`} loading="lazy" onError={hideBrokenImage} />
              {index < 2 && <span className="tile-flag">Most booked</span>}
              <div className="tile-body">
                <div className="tile-name">
                  <svg className="tile-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  {district.label}
                </div>
                <div className="tile-meta">{district.blurb}</div>
                {/* Only shown when the count is real and non-zero. A belt with
                    nothing listed yet simply says nothing rather than
                    advertising "0 spaces". */}
                {countsAreComplete && spacesPerCity[district.value] > 0 && (
                  <div className="tile-count">
                    {spacesPerCity[district.value]} {spacesPerCity[district.value] === 1 ? 'space' : 'spaces'} listed
                  </div>
                )}
              </div>
              <span className="tile-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Live listings ------------------------------------------------------ */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>{beltLabel ? `Featured studios in ${beltLabel}` : 'Featured studios'}</h2>
            <p>
              {beltLabel
                ? `Spaces in ${beltLabel}, ready for your next shoot.`
                : 'Handpicked spaces for your next shoot.'}
            </p>
          </div>
          <Link to={belt ? `/studios?cities=${encodeURIComponent(belt)}` : '/studios'} className="section-link">
            View all studios →
          </Link>
        </div>

        <DataState loading={loading} error={error}>
          {/* Two different empty states. Nothing listed anywhere is a young
              marketplace; nothing listed in the chosen belt is a filter the
              visitor can undo, and telling them so is the whole point of
              filtering here rather than sending them to the search page. */}
          {studios.length === 0 && belt ? (
            <div className="empty-state">
              <h3>No spaces in {beltLabel} yet</h3>
              <p>Nothing is listed in this locality so far. Clear the location to see every space.</p>
              <Button variant="outline" onClick={() => choose('')}>
                Show all locations
              </Button>
            </div>
          ) : studios.length === 0 ? (
            <div className="empty-state">
              <h3>No spaces listed yet</h3>
              <p>Once owners publish and an admin approves them, they appear here.</p>
              <LinkButton to="/list-your-studio" variant="outline">
                List the first space
              </LinkButton>
            </div>
          ) : (
            <div className="studio-grid studio-grid-rail">
              {studios.map((studio) => (
                <StudioCard key={studio.id} studio={studio} />
              ))}
            </div>
          )}
        </DataState>
      </section>

      {/* How it works, as one band rather than a section of its own --------- */}
      <section className="section">
        <div className="flow-band">
          <div className="flow-intro">
            <h3>From discovery to booking</h3>
            <p>Find. Compare. Book. Shoot.</p>
          </div>

          <ol className="flow-steps">
            {FLOW.map((step, index) => (
              <li key={step.title} className="flow-step">
                {index > 0 && (
                  <span className="flow-arrow" aria-hidden="true">
                    ›
                  </span>
                )}
                <span className="flow-step-main">
                  <svg className="flow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {step.icon}
                  </svg>
                  <span className="flow-step-title">{step.title}</span>
                  <span className="flow-step-sub">{step.sub}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="flow-cta">
            <LinkButton to="/list-your-studio">List your space →</LinkButton>
            <p>Turn your studio into income</p>
          </div>
        </div>
      </section>

    </>
  );
}
