import { useCallback, useState } from 'react';

/**
 * Keeps the values of a form. Works for text inputs and checkboxes.
 *   <input name="city" value={values.city} onChange={handleChange} />
 */
export function useFormValues(initialValues) {
  const [values, setValues] = useState(initialValues);

  const handleChange = useCallback((event) => {
    const { name, type, value, checked } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  }, []);

  return { values, setValues, handleChange };
}
