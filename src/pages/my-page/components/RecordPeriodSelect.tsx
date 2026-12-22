import { IconChevronDownLine } from '@karrotmarket/react-monochrome-icon';
import { useEffect, useId, useRef, useState } from 'react';
import * as styles from './RecordPeriodSelect.css';

const label = (months: number) => (months ? `최근 ${months}개월` : '전체 기간');

export function RecordPeriodSelect({
  months,
  maxMonths,
  onChange,
}: {
  months: number;
  maxMonths?: 12;
  onChange: (months: number) => void;
}) {
  const periods = [1, 3, 6, maxMonths ?? 0];
  const selected = periods.indexOf(months);
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) options.current[selected]?.focus({ preventScroll: true });
  }, [open, selected]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <div className={styles.root}>
      <button
        type='button'
        ref={trigger}
        className={styles.trigger}
        aria-label={`조회 기간, ${label(months)}`}
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onMouseDown={(event) => {
          if (open) event.preventDefault();
        }}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {label(months)}
        <IconChevronDownLine size={open ? 20 : 16} aria-hidden />
      </button>
      {open && (
        <div
          className={styles.list}
          id={listId}
          role='listbox'
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setOpen(false);
          }}
          aria-label='조회 기간'
          tabIndex={-1}
        >
          {periods.map((value, index) => (
            <button
              key={value}
              ref={(node) => {
                options.current[index] = node;
              }}
              type='button'
              role='option'
              aria-selected={months === value}
              className={styles.option}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(value);
                close();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  close();
                  return;
                }
                const next = {
                  ArrowUp: Math.max(0, index - 1),
                  ArrowDown: Math.min(periods.length - 1, index + 1),
                  Home: 0,
                  End: periods.length - 1,
                }[event.key];
                if (next !== undefined) {
                  event.preventDefault();
                  options.current[next]?.focus();
                }
              }}
            >
              {label(value)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
