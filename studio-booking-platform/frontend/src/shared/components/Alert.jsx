/** type: error | success | info | warning. Shows nothing when there is no message. */
export default function Alert({ type = 'error', message }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${type}`} role="alert">
      {message}
    </div>
  );
}
