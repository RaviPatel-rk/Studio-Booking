import { Link } from 'react-router-dom';
import { classNames } from '@/shared/utils/classNames';

/** A link that looks like a button. Same variants and sizes as Button. */
export default function LinkButton({ to, variant = 'primary', size = 'md', block = false, className, children }) {
  const classes = classNames(
    'btn',
    `btn-${variant}`,
    size !== 'md' && `btn-${size}`,
    block && 'btn-block',
    className,
  );

  return (
    <Link to={to} className={classes}>
      {children}
    </Link>
  );
}
