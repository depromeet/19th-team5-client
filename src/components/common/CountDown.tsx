import {
  type ComponentPropsWithRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import countdownOne from '@/assets/icons/countdownOne.svg';
import countdownThree from '@/assets/icons/countdownThree.svg';
import countdownTwo from '@/assets/icons/countdownTwo.svg';
import * as styles from './CountDown.css';

export type CountDownProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  seconds?: number;
  description?: (remaining: number) => ReactNode;
  onComplete?: () => void;
};

const digits = [countdownOne, countdownTwo, countdownThree];

const defaultDescription = (remaining: number) =>
  remaining === 1
    ? '곧 면접이 시작됩니다.'
    : `${remaining}초뒤 면접이 시작됩니다.`;

export const CountDown = ({
  seconds = 3,
  description = defaultDescription,
  onComplete,
  className,
  ...props
}: CountDownProps) => {
  const start = Math.max(1, Math.floor(seconds));
  const [remaining, setRemaining] = useState(start);
  const [prevStart, setPrevStart] = useState(start);
  const onCompleteRef = useRef(onComplete);

  // seconds가 바뀌면 처음부터 다시 센다.
  if (prevStart !== start) {
    setPrevStart(start);
    setRemaining(start);
  }

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const id = setTimeout(() => {
      if (remaining > 1) {
        setRemaining(remaining - 1);
      } else {
        onCompleteRef.current?.();
      }
    }, 1000);

    return () => clearTimeout(id);
  }, [remaining]);

  return (
    <div
      role='timer'
      aria-label={`면접 시작까지 ${remaining}초`}
      className={[styles.countDown, className].filter(Boolean).join(' ')}
      {...props}
    >
      <div className={styles.circle} aria-hidden>
        {remaining > digits.length && remaining}
        {digits.map((src, index) => (
          <img
            key={src}
            className={styles.digit}
            data-active={remaining === index + 1}
            src={src}
            alt=''
          />
        ))}
      </div>
      <p className={styles.description} aria-live='polite'>
        {description(remaining)}
      </p>
    </div>
  );
};
