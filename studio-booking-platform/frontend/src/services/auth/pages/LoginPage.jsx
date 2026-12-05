import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { useAuth } from '../context/AuthContext';
import { homePathFor } from '../utils/homePath';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { values, handleChange } = useFormValues({ identifier: '', password: '' });

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    const user = await login(values);
    // Go back to the page that asked for a login, otherwise to the user's own home.
    const requestedPage = location.state?.from?.pathname;
    navigate(requestedPage || homePathFor(user), { replace: true });
  });

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <div className="card auth-card">
      <h2 className="card-title">Log in</h2>
      <Alert type="error" message={error} />

      <form onSubmit={handleSubmit}>
        <FormField
          label="Email or phone"
          name="identifier"
          value={values.identifier}
          onChange={handleChange}
          error={fieldErrors.identifier}
          autoComplete="username"
          required
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
          autoComplete="current-password"
          required
        />

        <div className="auth-links">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        <Button type="submit" block disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </Button>
      </form>

      <p className="auth-footer">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </div>
  );
}
