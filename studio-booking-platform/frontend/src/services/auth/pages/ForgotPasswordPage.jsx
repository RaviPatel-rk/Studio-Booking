import { useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { authApi } from '../api/authApi';

/** Step 1: ask for a code. Step 2: enter the code and a new password. */
export default function ForgotPasswordPage() {
  const [step, setStep] = useState('request');
  const [done, setDone] = useState(false);
  const { values, handleChange } = useFormValues({ target: '', code: '', newPassword: '' });

  const requestCode = useSubmit(async () => {
    await authApi.forgotPassword(values.target);
    setStep('reset');
  });

  const resetPassword = useSubmit(async () => {
    await authApi.resetPassword(values.target, values.code, values.newPassword);
    setDone(true);
  });

  if (done) {
    return (
      <div className="card auth-card">
        <h2 className="card-title">Password changed</h2>
        <Alert type="success" message="Your password was changed. Log in with the new password." />
        <Link to="/login" className="btn btn-primary btn-block">
          Go to log in
        </Link>
      </div>
    );
  }

  const active = step === 'request' ? requestCode : resetPassword;

  function handleSubmit(event) {
    event.preventDefault();
    active.submit();
  }

  return (
    <div className="card auth-card">
      <h2 className="card-title">Reset your password</h2>
      <Alert type="error" message={active.error} />
      {step === 'reset' && (
        <Alert type="info" message="If the account exists, a 6-digit code was sent. It is valid for 5 minutes." />
      )}

      <form onSubmit={handleSubmit}>
        <FormField
          label="Email or phone"
          name="target"
          value={values.target}
          onChange={handleChange}
          disabled={step === 'reset'}
          required
        />

        {step === 'reset' && (
          <>
            <FormField
              label="6-digit code"
              name="code"
              value={values.code}
              onChange={handleChange}
              error={active.fieldErrors.code}
              inputMode="numeric"
              maxLength={6}
              required
            />
            <FormField
              label="New password"
              name="newPassword"
              type="password"
              value={values.newPassword}
              onChange={handleChange}
              error={active.fieldErrors.newPassword}
              hint="At least 8 characters"
              autoComplete="new-password"
              required
            />
          </>
        )}

        <Button type="submit" block disabled={active.submitting}>
          {step === 'request' ? 'Send code' : 'Change password'}
        </Button>
      </form>

      <p className="auth-footer">
        <Link to="/login">Back to log in</Link>
      </p>
    </div>
  );
}
