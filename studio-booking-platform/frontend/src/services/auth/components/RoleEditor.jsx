import { useState } from 'react';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import CheckboxGroup from '@/shared/components/CheckboxGroup';
import { ALL_ROLES } from '@/shared/constants';
import { getErrorMessage } from '@/shared/api/apiError';
import { userApi } from '../api/userApi';

/** Lets an admin replace a user's roles. `onSaved` receives the updated user. */
export default function RoleEditor({ user, onSaved, onCancel }) {
  const [roles, setRoles] = useState(user.roles);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const items = ALL_ROLES.map((role) => ({ id: role, label: role }));

  async function save() {
    setSaving(true);
    setError('');
    try {
      onSaved(await userApi.updateUserRoles(user.id, roles));
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="role-editor">
      <Alert type="error" message={error} />
      <CheckboxGroup legend={`Roles for ${user.name}`} items={items} selectedIds={roles} onChange={setRoles} />
      <div className="row">
        <Button size="sm" onClick={save} disabled={saving || roles.length === 0}>
          Save roles
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
