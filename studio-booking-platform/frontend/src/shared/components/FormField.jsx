import { classNames } from '@/shared/utils/classNames';

/**
 * A label, an input and an error message together.
 * Use `as="textarea"` for a text area, or pass `options` to get a drop-down.
 *   <FormField label="City" name="city" value={values.city} onChange={handleChange} error={fieldErrors.city} />
 */
export default function FormField({
  label,
  name,
  as = 'input',
  options,
  error,
  hint,
  className,
  children,
  ...inputProps
}) {
  const inputClass = classNames('input', error && 'input-invalid');
  const id = `field-${name}`;

  let control;
  if (options) {
    control = (
      <select id={id} name={name} className={inputClass} {...inputProps}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  } else if (as === 'textarea') {
    control = <textarea id={id} name={name} className={inputClass} {...inputProps} />;
  } else {
    control = <input id={id} name={name} className={inputClass} {...inputProps} />;
  }

  return (
    <div className={classNames('field', className)}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}
      {control}
      {children}
      {hint && !error && <p className="field-hint">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
