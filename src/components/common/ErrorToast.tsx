import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Toast } from './Toast';
import { failure } from './Toast.css';

export function ErrorToast({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    // 네이티브 모달이 열려 있어도 토스트가 그 위에 보이도록 한다.
    ref.current?.showPopover?.();
    const timer = window.setTimeout(() => setVisible(false), 4000);
    return () => window.clearTimeout(timer);
  }, []);
  return visible ? (
    <Toast ref={ref} popover='manual' role='alert' className={failure}>
      {children}
    </Toast>
  ) : null;
}
