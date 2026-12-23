import { type ReactNode, useEffect, useState } from 'react';
import { GNB } from '@/components/common/GNB';
import { Toast } from '@/components/common/Toast';
import { gnbLabels } from '@/constants/common/gnbLabels';
import * as styles from './AuthLayout.css';

export function AuthToast({
  message,
  error = false,
}: {
  message: string;
  error?: boolean;
}) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    visible && (
      <Toast
        showsCheck
        className={styles.toast}
        role={error ? 'alert' : 'status'}
      >
        {message}
      </Toast>
    )
  );
}

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.page}>
      <GNB
        variant='landing'
        labels={gnbLabels.landing}
        aboutHref='/#service'
        loginTo='/login'
      />
      <main className={styles.main}>
        <section className={styles.card} aria-labelledby='auth-heading'>
          <div className={styles.brand}>MOING</div>
          <h1 id='auth-heading' className={styles.title}>
            {title}
          </h1>
          <p className={styles.description}>{description}</p>
          {children}
        </section>
      </main>
    </div>
  );
}
