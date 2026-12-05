import { Link } from 'react-router-dom';
import LinkButton from '@/shared/components/LinkButton';
import { ROLES } from '@/shared/constants';
import { useAuth } from '@/services/auth/context/AuthContext';

/** Route: /list-your-studio - landing / studio host intro page. */
export default function HomePage() {
  const { isLoggedIn, hasRole } = useAuth();
  const isOwner = hasRole(ROLES.OWNER);

  return (
    <>
      <section className="card text-center">
        <h1>Book or list a studio for your next shoot, session or class</h1>
        <p className="text-muted">
          Photography, videography, music recording, podcasts, dance and more. Compare studios or list your creative space.
        </p>
        <div className="row row-center">
          {isOwner || isLoggedIn ? (
            <>
              <LinkButton to="/owner/studios/create" size="lg">
                Add a studio
              </LinkButton>
              <LinkButton to="/owner/studios" variant="outline" size="lg">
                Manage my studios
              </LinkButton>
            </>
          ) : (
            <>
              <LinkButton to="/register" size="lg">
                List your studio
              </LinkButton>
              <LinkButton to="/studios" variant="outline" size="lg">
                Browse studios
              </LinkButton>
            </>
          )}
        </div>
      </section>

      {isOwner || isLoggedIn ? (
        <p className="text-center text-muted mt-5">
          Ready to list a new space? <Link to="/owner/studios/create">Add a studio</Link> and start accepting bookings.
        </p>
      ) : (
        <p className="text-center text-muted mt-5">
          Already have a studio? <Link to="/register">Create an owner account</Link> and add it in minutes.
        </p>
      )}
    </>
  );
}
