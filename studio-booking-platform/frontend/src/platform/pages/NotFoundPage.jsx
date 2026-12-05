import LinkButton from '@/shared/components/LinkButton';

export default function NotFoundPage() {
  return (
    <div className="empty-state">
      <h2>Page not found</h2>
      <p>The page you are looking for does not exist.</p>
      <LinkButton to="/">Back to home</LinkButton>
    </div>
  );
}
