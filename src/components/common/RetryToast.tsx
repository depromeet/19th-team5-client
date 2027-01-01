import { useState } from 'react';
import { Button } from './Button';
import { Toast } from './Toast';
import { withActions } from './Toast.css';

export function RetryToast({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => Promise<unknown>;
}) {
  const [pending, setPending] = useState(false);
  async function retry() {
    setPending(true);
    try {
      await onRetry();
    } finally {
      setPending(false);
    }
  }

  return (
    <Toast role='alert' className={withActions}>
      {message}
      <Button
        variant='secondary'
        size='small'
        disabled={pending}
        onClick={retry}
      >
        다시 시도
      </Button>
    </Toast>
  );
}
