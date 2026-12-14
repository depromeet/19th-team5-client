import IconCheckmarkFill from '@karrotmarket/react-monochrome-icon/IconCheckmarkFill';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { visuallyHidden } from '@/styles/a11y.css';
import * as styles from './Checkbox.css';
import { chip } from './Chip.css';
import { type SelectButtonTone, selectButton } from './SelectButton.css';

function joinClassNames(...classNames: (string | undefined)[]) {
  return classNames.filter(Boolean).join(' ');
}

type CheckboxInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children'
>;

export type CheckboxVariant = 'check' | 'chip' | 'selectButton';

export type CheckboxProps = CheckboxInputProps &
  (
    | { variant?: 'check'; children?: never; tone?: never }
    | { variant: 'chip'; children: ReactNode; tone?: never }
    | { variant: 'selectButton'; children: ReactNode; tone?: SelectButtonTone }
  );

export const Checkbox = (props: CheckboxProps) => {
  if (props.variant === 'chip' || props.variant === 'selectButton') {
    const { variant, tone, className, children, ...inputProps } = props;
    const appearance =
      variant === 'chip' ? chip({ tone: 'neutral' }) : selectButton({ tone });

    return (
      <label className={joinClassNames(styles.root, className)}>
        <input type='checkbox' className={visuallyHidden} {...inputProps} />
        <span className={appearance}>{children}</span>
      </label>
    );
  }

  const { variant: _variant, tone: _tone, className, ...inputProps } = props;

  return (
    <span className={joinClassNames(styles.root, className)}>
      <input type='checkbox' className={styles.overlayInput} {...inputProps} />
      <span className={styles.box} aria-hidden>
        <IconCheckmarkFill size={12} className={styles.checkIcon} />
      </span>
    </span>
  );
};
