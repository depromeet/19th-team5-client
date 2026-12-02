import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { GNB } from '@/components/common/GNB';
import { gnbLabels } from '@/constants/common/gnbLabels';
import * as styles from './AuthLayout.css';

export function AuthLayout({
  brand,
  title,
  description,
  children,
}: {
  brand?: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { state } = useLocation();
  return (
    <div className={styles.page}>
      <GNB
        variant='guest'
        labels={gnbLabels.guest}
        lobbyTo='/lobby'
        aboutTo='/#service'
        onLogin={() => navigate('/login', { state })}
        onEnter={() => navigate('/signup', { state })}
      />
      <main className={styles.main}>
        <section className={styles.card} aria-labelledby='auth-heading'>
          {brand}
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
