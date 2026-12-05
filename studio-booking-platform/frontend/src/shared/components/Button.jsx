import { classNames } from '@/shared/utils/classNames';

/**
 * variant: primary | secondary | outline | danger | ghost
 * size: sm | md | lg
 * The look of each variant is in styles/main.css.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  type = 'button',
  className,
  children,
  ...rest
}) {
  const classes = classNames(
    'btn',
    `btn-${variant}`,
    size !== 'md' && `btn-${size}`,
    block && 'btn-block',
    className,
  );

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
