import type { ComponentPropsWithRef } from 'react';
import { type IconButtonVariants, iconButton } from './IconButton.css';

export type IconButtonProps = ComponentPropsWithRef<'button'> &
  IconButtonVariants &
  ({ 'aria-label': string } | { 'aria-labelledby': string });

export function IconButton({
  type = 'button',
  variant,
  size,
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={[iconButton({ variant, size }), className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <span aria-hidden='true'>{children}</span>
    </button>
  );
}
