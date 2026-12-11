import { type ComponentPropsWithRef, type ReactNode, useId } from 'react';
import { visuallyHidden } from '@/styles/a11y.css';
import * as styles from './AddButton.css';

function joinClassNames(...classNames: (string | false | undefined)[]) {
  return classNames.filter(Boolean).join(' ');
}

export type AddButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'circle' | 'box';
  limited?: boolean;
  description?: ReactNode;
};

export const AddButton = ({
  type = 'button',
  variant = 'circle',
  limited = false,
  description,
  disabled,
  className,
  id,
  children,
  'aria-describedby': ariaDescribedBy,
  ...props
}: AddButtonProps) => {
  const generatedId = useId();
  const buttonId = id ?? generatedId;
  const descriptionId = `${buttonId}-description`;
  const hasDescription =
    limited && description !== undefined && description !== null;

  return (
    <div
      className={joinClassNames(styles.root, className)}
      data-variant={variant}
      data-limited={limited || undefined}
    >
      <button
        type={type}
        className={
          variant === 'circle' ? styles.circleButton : styles.boxButton
        }
        {...props}
        id={buttonId}
        disabled={disabled || limited}
        aria-describedby={
          joinClassNames(ariaDescribedBy, hasDescription && descriptionId) ||
          undefined
        }
      >
        {variant === 'circle' && (
          <span className={styles.circle} aria-hidden='true'>
            <svg
              width='12'
              height='12'
              viewBox='0 0 12 12'
              fill='none'
              aria-hidden='true'
            >
              <path
                d='M6 1v10M1 6h10'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
              />
            </svg>
          </span>
        )}
        <span
          className={
            variant === 'circle' && hasDescription ? visuallyHidden : undefined
          }
        >
          {children}
        </span>
      </button>
      {hasDescription && (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      )}
    </div>
  );
};
