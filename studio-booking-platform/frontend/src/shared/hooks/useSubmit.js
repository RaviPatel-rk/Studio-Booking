import { useCallback, useState } from 'react';
import { getErrorMessage, getFieldErrors } from '@/shared/api/apiError';

/**
 * Runs an async action (usually an API call) and tracks its progress.
 *   const { submit, submitting, error, fieldErrors } = useSubmit(async () => { await api.save(values); });
 *   <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
 * `submit` resolves to the action's result, or undefined when the action failed.
 */
export function useSubmit(action) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const submit = useCallback(
    async (...args) => {
      setSubmitting(true);
      setError('');
      setFieldErrors({});
      try {
        return await action(...args);
      } catch (caught) {
        setError(getErrorMessage(caught));
        setFieldErrors(getFieldErrors(caught));
        return undefined;
      } finally {
        setSubmitting(false);
      }
    },
    [action],
  );

  return { submit, submitting, error, fieldErrors, setError };
}
