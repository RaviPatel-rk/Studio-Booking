/**
 * The backend answers errors as { timestamp, status, message, errors }.
 * "errors" maps a field name to its message when validation fails.
 * The gateway answers 401 and 403 without a body, so those are handled by status.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const response = error?.response;

  if (response?.data?.message) return response.data.message;
  if (response?.status === 401) return 'Please log in to continue.';
  if (response?.status === 403) return 'You do not have permission to do this.';
  if (!response && error?.request) return 'Cannot reach the server. Please try again.';

  return fallback;
}

/** Field-level messages, for example { phone: "must be 10-15 digits" }. */
export function getFieldErrors(error) {
  return error?.response?.data?.errors || {};
}

/** One line for forms with many rows: "bands[0].hourlyPrice: must be at least 0.01". Empty when there are none. */
export function formatFieldErrors(fieldErrors) {
  return Object.entries(fieldErrors)
    .map(([field, message]) => `${field}: ${message}`)
    .join('; ');
}
