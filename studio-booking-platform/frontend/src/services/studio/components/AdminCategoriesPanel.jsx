import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import StatusBadge from '@/shared/components/StatusBadge';
import { CATEGORY_STATUS } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { adminCatalogApi } from '../api/adminStudioApi';

/** Create and rename categories, and switch them on or off. Categories are never deleted. */
export default function AdminCategoriesPanel() {
  const { data: categories, loading, error, reload } = useFetch(() => adminCatalogApi.listCategories(), []);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [actionError, setActionError] = useState('');

  async function perform(action) {
    setActionError('');
    try {
      await action();
      reload();
      return true;
    } catch (caught) {
      setActionError(getErrorMessage(caught));
      return false;
    }
  }

  async function addCategory(event) {
    event.preventDefault();
    const created = await perform(() => adminCatalogApi.createCategory({ name, description }));
    if (created) {
      setName('');
      setDescription('');
    }
  }

  function toggleStatus(category) {
    const next = category.status === CATEGORY_STATUS.ACTIVE ? CATEGORY_STATUS.INACTIVE : CATEGORY_STATUS.ACTIVE;
    perform(() => adminCatalogApi.updateCategoryStatus(category.id, next));
  }

  function rename(category) {
    const newName = window.prompt('New category name', category.name);
    if (newName && newName.trim() !== category.name) {
      perform(() => adminCatalogApi.updateCategory(category.id, { name: newName.trim(), description: category.description }));
    }
  }

  return (
    <div className="card">
      <h3 className="card-title">Categories</h3>
      <Alert type="error" message={actionError} />

      <form className="catalog-form" onSubmit={addCategory}>
        <FormField label="Name" name="categoryName" value={name} onChange={(event) => setName(event.target.value)} required />
        <FormField
          label="Description"
          name="categoryDescription"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <Button type="submit">Add category</Button>
      </form>

      <DataState loading={loading} error={error}>
        {categories?.map((category) => (
          <div key={category.id} className="catalog-row">
            <div>
              <strong>{category.name}</strong> <StatusBadge value={category.status} />
              {category.description && <div className="text-muted">{category.description}</div>}
            </div>
            <div className="table-actions">
              <Button size="sm" variant="outline" onClick={() => rename(category)}>
                Rename
              </Button>
              <Button size="sm" variant="secondary" onClick={() => toggleStatus(category)}>
                {category.status === CATEGORY_STATUS.ACTIVE ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          </div>
        ))}
      </DataState>
    </div>
  );
}
