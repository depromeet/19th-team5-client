import * as styles from './ReservationLayout.css';

export function ReservationNoticesPage() {
  return (
    <>
      <header>
        <h1 className={styles.heading}>
          놓치지 않도록, 다음 약속을 알려드려요.
        </h1>
        <p className={styles.subtitle}>예약한 면접 소식을 확인해요.</p>
      </header>
      <section aria-label='알림 목록' className={styles.stack}>
        <p className={styles.muted}>새로운 면접 소식이 없어요.</p>
      </section>
    </>
  );
}
