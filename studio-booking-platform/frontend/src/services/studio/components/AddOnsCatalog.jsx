import { useMemo, useState } from 'react';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import { ADD_ON_CATEGORIES, ENQUIRY_TYPE, PRICE_UNIT_LABELS } from '@/shared/constants';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatPrice } from '@/shared/utils/format';
import { addOnApi } from '../api/addOnApi';
import EnquiryForm from './EnquiryForm';

/**
 * The add-on catalogue with pick-and-request. Used on its own (the Add-ons page) and inside a studio page, where
 * `studioId` ties the request to that studio so we quote it together. Selecting items reveals the enquiry form;
 * nothing is charged here - our team follows up.
 */
export default function AddOnsCatalog({ studioId = null, title = 'Add-ons for your shoot' }) {
  const { data, loading, error } = useFetch(() => addOnApi.list(), []);
  const [selectedIds, setSelectedIds] = useState([]);
  const [requesting, setRequesting] = useState(false);

  const grouped = useMemo(() => {
    const byCategory = new Map(ADD_ON_CATEGORIES.map((c) => [c.value, []]));
    for (const addOn of data || []) {
      if (!byCategory.has(addOn.category)) byCategory.set(addOn.category, []);
      byCategory.get(addOn.category).push(addOn);
    }
    return ADD_ON_CATEGORIES.map((c) => ({ ...c, items: byCategory.get(c.value) || [] })).filter(
      (group) => group.items.length > 0,
    );
  }, [data]);

  const selected = useMemo(
    () => (data || []).filter((addOn) => selectedIds.includes(addOn.id)),
    [data, selectedIds],
  );

  function toggle(id) {
    setRequesting(false);
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <section className="addons">
      <div className="addons-head">
        <h2>{title}</h2>
        <p className="text-muted">
          Hire a vanity van, vehicles, gear or crew {studioId ? 'with this studio' : 'on their own or with any space'}.
          Pick what you need and we will send you a quote.
        </p>
      </div>

      <DataState loading={loading} error={error}>
        {grouped.map((group) => (
          <div key={group.value} className="addon-group">
            <h3 className="addon-group-title">{group.label}</h3>
            <div className="addon-grid">
              {group.items.map((addOn) => {
                const isSelected = selectedIds.includes(addOn.id);
                return (
                  <button
                    type="button"
                    key={addOn.id}
                    className={isSelected ? 'addon-card selected' : 'addon-card'}
                    onClick={() => toggle(addOn.id)}
                    aria-pressed={isSelected}
                  >
                    <span className="addon-check" aria-hidden="true">
                      {isSelected ? '✓' : '+'}
                    </span>
                    <span className="addon-name">{addOn.name}</span>
                    {addOn.description && <span className="addon-desc">{addOn.description}</span>}
                    <span className="addon-price">
                      {addOn.priceAmount == null ? (
                        'On request'
                      ) : (
                        <>
                          {formatPrice(addOn.priceAmount)}{' '}
                          <small>{PRICE_UNIT_LABELS[addOn.priceUnit] || ''}</small>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </DataState>

      {selected.length > 0 && !requesting && (
        <div className="addon-bar">
          <span>
            {selected.length} add-on{selected.length === 1 ? '' : 's'} selected
          </span>
          <Button size="sm" onClick={() => setRequesting(true)}>
            Request a quote
          </Button>
        </div>
      )}

      {requesting && selected.length > 0 && (
        <div className="addon-enquiry card">
          <h3>Request these add-ons</h3>
          <EnquiryForm type={ENQUIRY_TYPE.ADD_ON} addOns={selected} studioId={studioId} compact />
        </div>
      )}
    </section>
  );
}
