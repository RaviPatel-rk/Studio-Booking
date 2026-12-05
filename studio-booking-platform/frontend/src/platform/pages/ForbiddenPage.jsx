import LinkButton from '@/shared/components/LinkButton';

/** Shown when a logged-in user opens a page their roles do not allow. */
export default function ForbiddenPage() {
  return (
    <div className="empty-state">
      <h2>You cannot open this page</h2>
      <p>Your account does not have the role this page needs.</p>
      <LinkButton to="/">Back to home</LinkButton>
    </div>
  );
}
