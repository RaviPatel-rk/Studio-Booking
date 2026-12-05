import Alert from './Alert';
import Spinner from './Spinner';

/**
 * Shows a spinner while loading, an error message if the call failed, and the children when data is ready.
 * Pages can then write only the "happy path":
 *   <DataState loading={loading} error={error}> ...render data... </DataState>
 */
export default function DataState({ loading, error, children }) {
  if (loading) return <Spinner />;
  if (error) return <Alert type="error" message={error} />;
  return children;
}
