/** Joins class names and skips empty ones: classNames('btn', isBig && 'btn-lg') gives "btn btn-lg". */
export function classNames(...names) {
  return names.filter(Boolean).join(' ');
}
