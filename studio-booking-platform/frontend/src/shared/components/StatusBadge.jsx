import { humanize } from '@/shared/utils/format';

/** Which badge colour each backend status uses. Anything not listed gets the neutral grey. */
const TONE_BY_VALUE = {
  ACTIVE: 'success',
  APPROVED: 'success',
  PENDING: 'warning',
  DRAFT: 'info',
  INACTIVE: 'danger',
  REJECTED: 'danger',
  BLOCKED: 'danger',
  OWNER: 'brand',
  ADMIN: 'brand',
  HOLD: 'warning',
  PENDING_PAYMENT: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'danger',
  COMPLETED: 'info',
};

export default function StatusBadge({ value }) {
  if (!value) return null;
  const tone = TONE_BY_VALUE[value];
  return <span className={tone ? `badge badge-${tone}` : 'badge'}>{humanize(value)}</span>;
}
