import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFormValues } from '@/shared/hooks/useFormValues';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { userApi } from '../api/userApi';
import VerifyBox from '../components/VerifyBox';
import { useAuth } from '../context/AuthContext';

/** Route: /account/profile */
export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [saved, setSaved] = useState(false);
  const { values, handleChange } = useFormValues({
    name: user.name,
    phone: user.phone,
    email: user.email || '',
  });

  const { submit, submitting, error, fieldErrors } = useSubmit(async () => {
    // An empty email field means "leave the email as it is".
    const updatedUser = await userApi.updateMe({ ...values, email: values.email.trim() || null });
    setUser(updatedUser);
    setSaved(true);
  });

  function handleSubmit(event) {
    event.preventDefault();
    setSaved(false);
    submit();
  }

  return (
    <>
      <PageHeader title="My profile" subtitle="Your details and verification status.">
        {user.roles.map((role) => (
          <StatusBadge key={role} value={role} />
        ))}
      </PageHeader>

      <div className="card auth-card-wide">
        <h3 className="card-title">Verification</h3>
        <VerifyBox label="Phone" target={user.phone} verified={user.phoneVerified} onVerified={setUser} />
        <VerifyBox label="Email" target={user.email} verified={user.emailVerified} onVerified={setUser} />
      </div>

      <div className="card auth-card-wide">
        <h3 className="card-title">Edit details</h3>
        <Alert type="error" message={error} />
        <Alert type="success" message={saved ? 'Profile saved.' : ''} />
        <Alert
          type="info"
          message="Changing your email or phone marks it as not verified until you confirm the new value."
        />

        <form onSubmit={handleSubmit}>
          <FormField label="Full name" name="name" value={values.name} onChange={handleChange} error={fieldErrors.name} required />
          <FormField label="Phone" name="phone" type="tel" value={values.phone} onChange={handleChange} error={fieldErrors.phone} required />
          <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} error={fieldErrors.email} />
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </div>
    </>
  );
}
