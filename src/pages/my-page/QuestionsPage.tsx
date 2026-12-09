import { useState } from 'react';
import { Link } from 'react-router';
import { button } from '@/components/common/Button.css';
import { reservationPaths } from '@/constants/common/paths';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { candidates } from '@/mocks/question-sheet/candidates';
import { useQuestionSheetStore } from '@/stores/question-sheet/questionSheetStore';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  interviewDuration,
} from '@/utils/reservation';
import * as styles from './MyPage.css';
import { PeriodSelect, periodStart } from './PeriodSelect';

export function QuestionsPage() {
  const [months, setMonths] = useState(3);
  const { now, upcoming } = useReservationSchedule();
  const rooms = useReservationStore((state) => state.rooms);
  const bookings = useReservationStore((state) => state.reservations);
  const saved = useQuestionSheetStore((state) => state.savedSheets);
  const next = upcoming.find(({ role }) => role === 'interviewer');
  const start = periodStart(now, months);
  const groups = rooms
    .filter(
      ({ id, startsAt }) =>
        startsAt >= start &&
        startsAt + interviewDuration <= now &&
        bookings.some(
          ({ roomId, role }) => roomId === id && role === 'interviewer',
        ),
    )
    .sort((left, right) => right.startsAt - left.startsAt)
    .flatMap((room) =>
      Object.entries(saved[room.id] ?? {}).flatMap(([candidateId, cards]) =>
        cards.length ? [{ room, candidateId, cards }] : [],
      ),
    );

  return (
    <section className={styles.panel}>
      <header className={styles.stack}>
        <h1>내 질문 보관함</h1>
        <p className={styles.muted}>
          면접관으로 만든 질문 카드를 모아볼 수 있어요.
        </p>
      </header>
      {next && (
        <div className={styles.banner}>
          <h2>
            {formatRoomDate(next.room.startsAt)}{' '}
            {formatRoomTime(next.room.startsAt)} · {next.room.job} · 면접관
          </h2>
          <p className={styles.muted}>
            {canPrepareQuestions(next.role, next.room.startsAt, now)
              ? '면접자별 질문을 최대 3개까지 만들 수 있어요.'
              : '면접 시작 1시간 전부터 질문을 만들 수 있어요.'}
          </p>
          {canPrepareQuestions(next.role, next.room.startsAt, now) && (
            <div>
              <Link
                className={button()}
                to={reservationPaths.questionSheet(next.room.id)}
              >
                질문 카드 만들기
              </Link>
            </div>
          )}
        </div>
      )}
      <div className={styles.row}>
        <h2>내가 만든 질문</h2>
        <PeriodSelect months={months} onChange={setMonths} />
      </div>
      {groups.length === 0 && (
        <p className={styles.notice}>보관된 질문이 없어요.</p>
      )}
      {groups.map(({ room, candidateId, cards }) => (
        <section className={styles.stack} key={`${room.id}:${candidateId}`}>
          <p className={styles.muted}>
            {formatRoomDate(room.startsAt)} {formatRoomTime(room.startsAt)} ·{' '}
            {room.job} ·{' '}
            {candidates.find(({ id }) => id === candidateId)?.label ??
              candidateId}{' '}
            · {cards.length}장
          </p>
          {cards.map((card, index) => (
            <details className={styles.card} key={card.id}>
              <summary className={styles.summary}>
                Q{index + 1}. {card.text}
              </summary>
              <div className={styles.stack}>
                <p>질문 의도 · {card.intent}</p>
                <p className={styles.notice}>
                  모범 답변 방향 · {card.answerGuide}
                </p>
              </div>
            </details>
          ))}
        </section>
      ))}
    </section>
  );
}
