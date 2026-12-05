import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { USER_STATUS } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { userApi } from '../api/userApi';
import RoleEditor from '../components/RoleEditor';
import { useAuth } from '../context/AuthContext';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All users' },
  { value: USER_STATUS.ACTIVE, label: 'Active' },
  { value: USER_STATUS.BLOCKED, label: 'Blocked' },
];

/** Route: /admin/users - list users, block or unblock them and change their roles. */
export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [editingUserId, setEditingUserId] = useState(null);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useFetch(() => userApi.listUsers({ status, page }), [status, page]);

  function changeFilter(event) {
    setStatus(event.target.value);
    setPage(0);
  }

  async function toggleBlocked(user) {
    const nextStatus = user.status === USER_STATUS.BLOCKED ? USER_STATUS.ACTIVE : USER_STATUS.BLOCKED;
    setActionError('');
    try {
      await userApi.updateUserStatus(user.id, nextStatus);
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  function handleRolesSaved() {
    setEditingUserId(null);
    reload();
  }

  return (
    <>
      <PageHeader title="Users" subtitle="Block accounts and manage roles." />
      <Alert type="error" message={actionError} />

      <FormField
        label="Show"
        name="statusFilter"
        value={status}
        onChange={changeFilter}
        options={STATUS_FILTER_OPTIONS}
        className="filter-field"
      />

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.content.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    isSelf={user.id === currentUser.id}
                    editing={editingUserId === user.id}
                    onToggleBlocked={() => toggleBlocked(user)}
                    onEditRoles={() => setEditingUserId(user.id)}
                    onRolesSaved={handleRolesSaved}
                    onCancelEdit={() => setEditingUserId(null)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </>
  );
}

function UserRow({ user, isSelf, editing, onToggleBlocked, onEditRoles, onRolesSaved, onCancelEdit }) {
  const blocked = user.status === USER_STATUS.BLOCKED;

  return (
    <>
      <tr>
        <td>{user.name}</td>
        <td>
          <div>{user.phone}</div>
          <div className="text-muted">{user.email || '-'}</div>
        </td>
        <td>
          <div className="row">
            {user.roles.map((role) => (
              <StatusBadge key={role} value={role} />
            ))}
          </div>
        </td>
        <td>
          <StatusBadge value={user.status} />
        </td>
        <td>
          <div className="table-actions">
            <Button size="sm" variant="outline" onClick={onEditRoles}>
              Roles
            </Button>
            {/* The backend refuses to let admins block themselves, so the button is hidden. */}
            {!isSelf && (
              <Button size="sm" variant={blocked ? 'secondary' : 'danger'} onClick={onToggleBlocked}>
                {blocked ? 'Unblock' : 'Block'}
              </Button>
            )}
          </div>
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={5}>
            <RoleEditor user={user} onSaved={onRolesSaved} onCancel={onCancelEdit} />
          </td>
        </tr>
      )}
    </>
  );
}
