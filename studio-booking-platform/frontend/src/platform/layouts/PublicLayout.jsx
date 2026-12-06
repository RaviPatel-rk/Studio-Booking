import { Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import LocationPrompt from '../components/LocationPrompt';
import Navbar from '../components/Navbar';

/** Frame for every page: top bar, content and footer. */
export default function PublicLayout() {
  return (
    <div className="app-shell">
      <LocationPrompt />
      <Navbar />
      <main className="app-main">
        <div className="container">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
