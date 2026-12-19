import { PassCard } from '@/components/common/PassCard';
import type { PassCardData } from '@/components/common/passCardLayout';
import * as styles from './RolePairIllustration.css';

const issuedAt = new Date(2026, 10, 20).getTime();
const visitor: PassCardData = {
  kind: 'visitor',
  size: 'M',
  name: '차분한 수달',
  portraitUrl: '/images/signup/boyPortrait.png',
  issuedAt,
  interviews: 2,
  levelLabel: 'Lv.1 지원자',
};
const employee: PassCardData = {
  kind: 'employee',
  size: 'M',
  name: '단단한 곰',
  portraitUrl: '/images/kimDaeriProfile.png',
  issuedAt,
  interviews: 120,
  likes: 99,
};

export function RolePairIllustration({ label }: { label: string }) {
  return (
    <div className={styles.frame} role='img' aria-label={label}>
      <div className={styles.scene} aria-hidden='true'>
        <div className={styles.glow} />
        <PassCard className={styles.visitorCard} data={visitor} />
        <PassCard className={styles.employeeCard} data={employee} />
      </div>
    </div>
  );
}
