import PageHeader from './PageHeader';

/**
 * Placeholder for a page whose backend service does not exist yet.
 * Keeps the route and the sidebar link working so the menu is complete.
 * `service` and `sprint` tell the next developer what has to be built first.
 */
export default function ComingSoon({ title, subtitle, service, sprint }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="coming-soon">
        <h3>Coming soon</h3>
        <p>
          This page is a skeleton. It needs <strong>{service}</strong>
          {sprint ? ` (PDF ${sprint})` : ''} to be built first.
        </p>
      </div>
    </>
  );
}
