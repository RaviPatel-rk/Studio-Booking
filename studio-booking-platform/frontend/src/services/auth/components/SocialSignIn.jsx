import { useState } from 'react';
import Alert from '@/shared/components/Alert';

/** Google's brand mark, drawn inline so no icon library is needed. */
function GoogleMark() {
  return (
    <svg className="auth-social-icon" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8a12 12 0 1 1 7.9-21l5.7-5.7A20 20 0 1 0 44 24c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C36.9 40.2 44 35 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg className="auth-social-icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M16.4 12.8c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9s-1.9-.9-3.2-.8c-1.6 0-3.1 1-3.9 2.4-1.7 2.9-.4 7.2 1.2 9.5.8 1.2 1.7 2.4 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8 2.2-1.2 3-2.3c.9-1.3 1.3-2.6 1.3-2.7 0 0-2.6-1-2.6-3.9zM14 5.4c.7-.8 1.1-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  );
}

/**
 * Google and Apple sign-in. auth-service issues its own JWTs from a password or
 * OTP only, so there is no OAuth callback to hand off to yet. Rather than fail
 * silently, the buttons say so until that endpoint exists.
 */
export default function SocialSignIn({ action = 'Sign in' }) {
  const [notice, setNotice] = useState('');

  return (
    <>
      <div className="auth-social">
        <button type="button" className="auth-social-btn" onClick={() => setNotice('google')}>
          <GoogleMark />
          {action} with Google
        </button>
        <button type="button" className="auth-social-btn" onClick={() => setNotice('apple')}>
          <AppleMark />
          {action} with Apple
        </button>
      </div>

      {notice && (
        <Alert
          type="info"
          message="Social sign-in is not connected yet. auth-service needs an OAuth callback before this works, so please use your email or phone below."
        />
      )}
    </>
  );
}
