import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { IconMoingLogo } from '@/assets/icons';
import * as navigation from '@/components/common/GNB.css';
import { gnbLabels } from '@/constants/common/gnbLabels';
import * as styles from './ReviewLayout.css';

export function ReviewLayout({
  header,
  children,
}: {
  header?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.page}>
      {header ?? (
        <header className={navigation.header}>
          <div className={navigation.content}>
            <Link
              className={navigation.logo}
              to='/'
              aria-label={gnbLabels.member.home}
            >
              <IconMoingLogo aria-hidden='true' />
            </Link>
          </div>
        </header>
      )}
      {children}
    </div>
  );
}
