import { Link, useNavigate } from 'react-router-dom';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { useAuth } from '../context/AuthContext';
import SocialSignIn from '../components/SocialSignIn';
import { homePathFor } from '../utils/homePath';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { values, handleChange } = useFormValues({
    name: '',
    phone: '',
    email: '',
    password: '',
    registerAsOwner: false,
  });

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    // The backend treats a missing email as "no email", not as an empty text.
    const user = await register({ ...values, email: values.email.trim() || null });
    navigate(homePathFor(user), { replace: true });
  });

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-head">
          <h1>Create your account</h1>
          <p>Book spaces, or list one of your own.</p>
        </div>

        <SocialSignIn action="Sign up" />

        <div className="auth-divider">or</div>

        <Alert type="error" message={error} />

      <form onSubmit={handleSubmit}>
        <FormField label="Full name" name="name" value={values.name} onChange={handleChange} error={fieldErrors.name} required />
        <FormField
          label="Mobile number"
          name="phone"
          type="tel"
          value={values.phone}
          onChange={handleChange}
          error={fieldErrors.phone}
          hint="We use this to reach you about a booking"
          placeholder="98200 00000"
          required
        />
        <FormField
          label="Email (optional)"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
          hint="At least 8 characters"
          autoComplete="new-password"
          required
        />

        <label className="checkbox-row">
          <input type="checkbox" name="registerAsOwner" checked={values.registerAsOwner} onChange={handleChange} />
          I also want to list a space of my own
        </label>

        <Button type="submit" block size="lg" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </Button>

        <p className="auth-terms">
          By continuing you agree to the platform terms and the way we handle your details.
        </p>
      </form>

        <p className="auth-footer">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
