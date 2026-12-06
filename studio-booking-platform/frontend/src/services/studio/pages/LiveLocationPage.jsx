import { ENQUIRY_TYPE } from '@/shared/constants';
import EnquiryForm from '../components/EnquiryForm';

/**
 * Route: /live-location. A real place shot on site - a hospital, school, bungalow, office. These are never listed
 * by owners; each one is sourced to order. So this page is a request form, not a catalogue.
 */
export default function LiveLocationPage() {
  return (
    <div className="enquiry-page">
      <section className="enquiry-intro">
        <span className="enquiry-kicker">Custom requirement</span>
        <h1>Shoot at a real location</h1>
        <p className="text-muted">
          Need a hospital ward, a school, a bungalow or a government office for your shoot? Tell us what the scene
          needs. We arrange the place, the permissions and the paperwork, so your team only has to turn up and roll.
        </p>
        <ul className="enquiry-points">
          <li>Permissions and on-site coordination handled for you</li>
          <li>Add a vanity van, vehicles or crew to the same request</li>
          <li>No listing to browse - we source it to your brief</li>
        </ul>
      </section>

      <section className="card enquiry-card">
        <h2>Tell us what you need</h2>
        <EnquiryForm type={ENQUIRY_TYPE.LIVE_LOCATION} />
      </section>
    </div>
  );
}
