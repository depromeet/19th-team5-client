import type { ComponentPropsWithRef } from 'react';
import { type SelectButtonVariants, selectButton } from './SelectButton.css';

export type SelectButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'aria-pressed'
> &
  SelectButtonVariants & { selected: boolean };

export function SelectButton({
  type = 'button',
  selected,
  tone,
  className,
  ...props
}: SelectButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={[selectButton({ tone }), className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}
