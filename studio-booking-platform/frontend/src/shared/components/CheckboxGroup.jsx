/**
 * A group of check boxes where several can be chosen (categories, amenities, roles).
 * `items` is a list of { id, label }. `selectedIds` and the value passed to `onChange` are arrays of ids.
 */
export default function CheckboxGroup({ legend, items, selectedIds, onChange, error }) {
  function toggle(id) {
    const next = selectedIds.includes(id) ? selectedIds.filter((value) => value !== id) : [...selectedIds, id];
    onChange(next);
  }

  return (
    <fieldset className="checkbox-group">
      <legend>{legend}</legend>
      <div className="checkbox-group-items">
        {items.map((item) => (
          <label key={item.id} className="checkbox-row">
            <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggle(item.id)} />
            {item.label}
          </label>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
    </fieldset>
  );
}
