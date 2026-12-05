import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { authApi } from '../api/authApi';

/**
 * Lets the user confirm an email or phone with a one-time code.
 *   label: "Phone" or "Email"   target: the value to verify   onVerified: called with the updated user
 */
export default function VerifyBox({ label, target, verified, onVerified }) {
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');

  const send = useSubmit(async () => {
    await authApi.sendOtp(target);
    setCodeSent(true);
  });

  const verify = useSubmit(async () => {
    const updatedUser = await authApi.verifyOtp(target, code);
    setCodeSent(false);
    setCode('');
    onVerified(updatedUser);
  });

  if (!target) return null;

  return (
    <div className="verify-box">
      <div className="verify-box-title">
        <span>
          {label}: {target}
        </span>
        <span className={verified ? 'badge badge-success' : 'badge badge-warning'}>
          {verified ? 'Verified' : 'Not verified'}
        </span>
      </div>

      {!verified && (
        <>
          <Alert type="error" message={send.error || verify.error} />
          {!codeSent ? (
            <Button variant="outline" size="sm" onClick={() => send.submit()} disabled={send.submitting}>
              Send code
            </Button>
          ) : (
            <div className="row">
              <FormField
                name={`code-${label}`}
                placeholder="6-digit code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                inputMode="numeric"
                maxLength={6}
                className="verify-code-field"
              />
              <Button size="sm" onClick={() => verify.submit()} disabled={verify.submitting || code.length !== 6}>
                Verify
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
