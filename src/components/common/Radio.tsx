import type { ComponentPropsWithRef, ReactNode } from 'react';
import { visuallyHidden } from '@/styles/a11y.css';
import { chip } from './Chip.css';
import * as styles from './Radio.css';
import { type SelectButtonTone, selectButton } from './SelectButton.css';

function joinClassNames(...classNames: (string | undefined)[]) {
  return classNames.filter(Boolean).join(' ');
}

type RadioInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children'
>;

export type RadioVariant = 'chip' | 'selectButton';

export type RadioProps = RadioInputProps & { children: ReactNode } & (
    | { variant?: 'chip'; tone?: never }
    | { variant: 'selectButton'; tone?: SelectButtonTone }
  );

export const Radio = ({
  variant = 'chip',
  tone,
  className,
  children,
  ...inputProps
}: RadioProps) => {
  const appearance =
    variant === 'chip' ? chip({ tone: 'neutral' }) : selectButton({ tone });

  return (
    <label className={joinClassNames(styles.root, className)}>
      <input type='radio' className={visuallyHidden} {...inputProps} />
      <span className={appearance}>{children}</span>
    </label>
  );
};
