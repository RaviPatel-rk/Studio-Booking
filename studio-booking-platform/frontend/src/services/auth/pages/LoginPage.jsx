import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { useAuth } from '../context/AuthContext';
import SocialSignIn from '../components/SocialSignIn';
import { homePathFor } from '../utils/homePath';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [method, setMethod] = useState('password');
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
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-head">
          <h1>Welcome back</h1>
          <p>Book a space in a few clicks.</p>
        </div>

        <SocialSignIn action="Continue" />

        <div className="auth-divider">or</div>

        <div className="auth-tabs">
          <button
            type="button"
            className={method === 'password' ? 'auth-tab is-active' : 'auth-tab'}
            onClick={() => setMethod('password')}
          >
            Email or phone
          </button>
          <button
            type="button"
            className={method === 'otp' ? 'auth-tab is-active' : 'auth-tab'}
            onClick={() => setMethod('otp')}
          >
            Phone OTP
          </button>
        </div>

        {method === 'password' ? (
          <form onSubmit={handleSubmit}>
            <Alert type="error" message={error} />
            <FormField
              label="Email or phone"
              name="identifier"
              value={values.identifier}
              onChange={handleChange}
              error={fieldErrors.identifier}
              autoComplete="username"
              placeholder="you@example.com or 98200 00000"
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

            <Button type="submit" block size="lg" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Log in'}
            </Button>
          </form>
        ) : (
          <OtpLoginPanel />
        )}

        <p className="auth-footer">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

/**
 * Logging in with a one-time code needs an auth-service endpoint that exchanges
 * a verified code for tokens. Today /auth/otp/verify only marks a phone or email
 * verified, so this panel shows the shape of the flow and says what is missing
 * rather than sending a code that cannot finish the login.
 */
function OtpLoginPanel() {
  const [phone, setPhone] = useState('');

  return (
    <div>
      <label className="field">
        <span className="field-label">Mobile number</span>
        <div className="auth-phone-row">
          <span className="auth-cc">+91</span>
          <input
            className="input"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="98200 00000"
            value={phone}
            onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
          />
        </div>
      </label>

      <Alert
        type="info"
        message="Logging in with a one-time code needs an auth-service endpoint that exchanges the code for a session. Until that is built, use your email or phone with a password."
      />

      <Button block size="lg" disabled>
        Send code
      </Button>
    </div>
  );
}
