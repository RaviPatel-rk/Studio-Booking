import AddOnsCatalog from '../components/AddOnsCatalog';

/**
 * Route: /add-ons. The extras a shoot hires alongside (or instead of) a space - vanity vans, vehicles, gear, crew,
 * catering. Browse, pick what you need and send a request. A producer who has a location but not these can book
 * them here; everything can also be combined with a studio from its own page.
 */
export default function AddOnsPage() {
  return (
    <div className="enquiry-page">
      <section className="enquiry-intro">
        <span className="enquiry-kicker">Shoot services</span>
        <h1>Add-ons for your shoot</h1>
        <p className="text-muted">
          Everything a set needs beyond the four walls. Hire these on their own, or add them to any studio when you
          book it. Pick what you want and we will send across a quote.
        </p>
      </section>

      <AddOnsCatalog title="Browse add-ons" />
    </div>
  );
}
