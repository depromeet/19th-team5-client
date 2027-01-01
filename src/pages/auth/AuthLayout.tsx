import { type ReactNode, useEffect, useState } from 'react';
import { GNB } from '@/components/common/GNB';
import { Toast } from '@/components/common/Toast';
import { gnbLabels } from '@/constants/common/gnbLabels';
import * as styles from './AuthLayout.css';

type Notice = { message: string; error?: boolean };

export function useAuthToast(initial?: Notice) {
  const [notice, setNotice] = useState(initial);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice((current) => (current === notice ? undefined : current));
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toast = notice && (
    <Toast
      showsCheck
      className={styles.toast}
      role={notice.error ? 'alert' : 'status'}
    >
      {notice.message}
    </Toast>
  );
  return { toast, setNotice };
}

export function AuthToast(props: Notice) {
  return useAuthToast(props).toast;
}

export function AuthLayout({
  screen = 'reset',
  title,
  description,
  children,
}: {
  screen?: 'login' | 'loginError' | 'signup' | 'reset';
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.page} data-screen={screen}>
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
