import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { ADD_ON_CATEGORIES, PRICE_UNIT_LABELS } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatPrice } from '@/shared/utils/format';
import { adminAddOnApi } from '../api/addOnApi';

const PRICE_UNITS = Object.keys(PRICE_UNIT_LABELS).map((value) => ({ value, label: value.replace('PER_', 'per ').toLowerCase() }));

const BLANK = {
  name: '',
  category: ADD_ON_CATEGORIES[0].value,
  description: '',
  priceAmount: '',
  priceUnit: 'PER_DAY',
  active: true,
  displayOrder: 0,
};

/** Route: /admin/add-ons. Create and manage the add-on catalogue shown to customers. */
export default function AdminAddOnsPage() {
  const { data, loading, error, reload } = useFetch(() => adminAddOnApi.list(), []);
  const [form, setForm] = useState(null); // null = closed; otherwise the values, with `id` when editing
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setActionError('');
    setForm({ ...BLANK });
  }

  function openEdit(addOn) {
    setActionError('');
    setForm({
      id: addOn.id,
      name: addOn.name,
      category: addOn.category,
      description: addOn.description || '',
      priceAmount: addOn.priceAmount ?? '',
      priceUnit: addOn.priceUnit,
      active: addOn.active,
      displayOrder: addOn.displayOrder,
    });
  }

  function change(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  }

  async function save(event) {
    event.preventDefault();
    setActionError('');
    setBusy(true);
    const body = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim() || null,
      priceAmount: form.priceAmount === '' ? null : Number(form.priceAmount),
      priceUnit: form.priceUnit,
      active: form.active,
      displayOrder: Number(form.displayOrder) || 0,
    };
    try {
      if (form.id) await adminAddOnApi.update(form.id, body);
      else await adminAddOnApi.create(body);
      setForm(null);
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function remove(addOn) {
    if (!window.confirm(`Delete "${addOn.name}"? This cannot be undone.`)) return;
    setActionError('');
    try {
      await adminAddOnApi.remove(addOn.id);
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  return (
    <>
      <PageHeader title="Add-ons" subtitle="Vanity vans, vehicles, gear and crew customers can request.">
        <Button onClick={openCreate}>Add an add-on</Button>
      </PageHeader>
      <Alert type="error" message={actionError} />

      {form && (
        <form className="card addon-admin-form" onSubmit={save}>
          <h2>{form.id ? 'Edit add-on' : 'New add-on'}</h2>
          <div className="form-grid">
            <FormField label="Name" name="name" value={form.name} onChange={change} required maxLength={150} />
            <FormField
              label="Category"
              name="category"
              value={form.category}
              onChange={change}
              options={ADD_ON_CATEGORIES}
            />
            <FormField
              label="Price (leave blank for 'on request')"
              name="priceAmount"
              type="number"
              min="0"
              step="100"
              value={form.priceAmount}
              onChange={change}
            />
            <FormField label="Charged" name="priceUnit" value={form.priceUnit} onChange={change} options={PRICE_UNITS} />
            <FormField label="Display order" name="displayOrder" type="number" value={form.displayOrder} onChange={change} />
          </div>
          <FormField label="Description" name="description" as="textarea" rows={2} value={form.description} onChange={change} maxLength={2000} />
          <label className="checkbox-row">
            <input type="checkbox" name="active" checked={form.active} onChange={change} />
            Visible to customers
          </label>
          <div className="row">
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <DataState loading={loading} error={error}>
        {data?.length === 0 ? (
          <EmptyState title="No add-ons yet" message="Add your first one so customers can request it." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Visible</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.map((addOn) => (
                  <tr key={addOn.id}>
                    <td>
                      <strong>{addOn.name}</strong>
                      {addOn.description && <div className="text-muted">{addOn.description}</div>}
                    </td>
                    <td>{ADD_ON_CATEGORIES.find((c) => c.value === addOn.category)?.label || addOn.category}</td>
                    <td>
                      {addOn.priceAmount == null
                        ? 'On request'
                        : `${formatPrice(addOn.priceAmount)} ${PRICE_UNIT_LABELS[addOn.priceUnit] || ''}`}
                    </td>
                    <td>
                      <StatusBadge value={addOn.active ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <Button size="sm" variant="outline" onClick={() => openEdit(addOn)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => remove(addOn)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataState>
    </>
  );
}
