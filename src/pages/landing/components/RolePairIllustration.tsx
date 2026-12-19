import { useEffect, useRef, useState } from 'react';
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
  const frame = useRef<HTMLDivElement>(null);
  // 출입증 이미지는 canvas로 만들어 비싸므로, 화면에 가까워질 때 처음 마운트하고 이후로는 유지한다.
  const [nearView, setNearView] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNearView(true);
        observer.disconnect();
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frame} className={styles.frame} role='img' aria-label={label}>
      <div className={styles.scene} aria-hidden='true'>
        <div className={styles.glow} />
        {nearView && (
          <>
            <PassCard className={styles.visitorCard} data={visitor} />
            <PassCard className={styles.employeeCard} data={employee} />
          </>
        )}
      </div>
    </div>
  );
}
