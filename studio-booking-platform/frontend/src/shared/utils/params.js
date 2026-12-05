/** Drops empty values so they are not sent as "?city=&q=". Arrays are kept when not empty. */
export function removeEmptyValues(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== '' && value !== null && value !== undefined;
    }),
  );
}

/** Axios option so that amenities=[1,2] is sent as ?amenities=1&amenities=2 (what Spring expects). */
export const repeatedArrayParams = { indexes: null };
