import { IconChevronDownLine } from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { offlineAuth } from '@/apis/client';
import type { PreparationQuestion } from '@/apis/preparationApi';
import { getQuestionArchive } from '@/apis/questionArchiveApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Glyph } from '@/components/common/Glyph';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { useQuestionSheetStore } from '@/stores/question-sheet/questionSheetStore';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  interviewDuration,
  memberWaitingRoomDuration,
  recordDate,
} from '@/utils/reservation';
import { QuestionAnswer } from './components/QuestionAnswer';
import { RecordPeriodSelect } from './components/RecordPeriodSelect';
import * as styles from './MyPage.css';
import { periodStart } from './PeriodSelect';
import * as archiveStyles from './QuestionsPage.css';

const preparationTimeNotice =
  '질문 작성 시간은 면접 시작 60분 전부터 15분 전까지예요.';

export function QuestionsPage() {
  return (
    <section className={archiveStyles.panel}>
      {offlineAuth ? <OfflineQuestions /> : <MemberQuestions />}
    </section>
  );
}

function OfflineQuestions() {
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
    .map((room) => ({
      room,
      cards: Object.values(saved[room.id] ?? {}).flat(),
    }))
    .filter(({ cards }) => cards.length > 0);

  return (
    <>
      {next && (
        <div className={styles.banner}>
          <h2>
            {formatRoomDate(next.room.startsAt)}{' '}
            {formatRoomTime(next.room.startsAt)} · {next.room.job} · 면접관
          </h2>
          <p className={styles.muted}>
            {canPrepareQuestions(next.role, next.room.startsAt, now)
              ? '면접자별 질문을 최대 3개까지 만들 수 있어요.'
              : preparationTimeNotice}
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
        <h1>내 질문 보관함</h1>
        <RecordPeriodSelect
          months={months}
          onChange={setMonths}
          maxMonths={12}
        />
      </div>
      {groups.length === 0 && (
        <div className={styles.empty}>
          <Glyph name='questionCard' />
          <p>보관된 질문이 없어요.</p>
          <span>면접관으로 참여하면 직접 만든 질문 카드를 볼 수 있어요.</span>
        </div>
      )}
      {groups.map(({ room, cards }) => (
        <QuestionGroup
          key={room.id}
          startsAt={room.startsAt}
          questions={cards.map((card) => ({
            id: card.id,
            question: card.text,
            intent: card.intent,
            answerGuide: card.answerGuide,
          }))}
        />
      ))}
    </>
  );
}

function MemberQuestions() {
  const [months, setMonths] = useState(3);
  const email = useAuthStore((state) => state.email);
  const archive = useQuery(
    {
      queryKey: ['question-archive', email, months],
      enabled: !!email,
      queryFn: ({ signal }) => getQuestionArchive(months, signal),
      retry: false,
    },
    queryClient,
  );
  const reservations = useMemberReservations();
  const now = useNow();
  const next = reservations.isSuccess
    ? reservations.data
        .filter(
          (item) =>
            (item.status === 'RESERVED' || item.status === 'ATTENDED') &&
            item.role === 'INTERVIEWER' &&
            item.room.status !== 'CANCELED' &&
            Date.parse(item.room.startsAt) + memberWaitingRoomDuration > now,
        )
        .sort(
          (a, b) => Date.parse(a.room.startsAt) - Date.parse(b.room.startsAt),
        )[0]
    : undefined;
  return (
    <>
      {next && (
        <div className={styles.banner}>
          <h2>
            {formatRoomDate(Date.parse(next.room.startsAt))}{' '}
            {formatRoomTime(Date.parse(next.room.startsAt))} · {next.room.title}{' '}
            · 면접관
          </h2>
          {now >= Date.parse(next.waitingRoomOpensAt) ? (
            <Link
              className={button()}
              to={interviewPaths.waitingRoom(String(next.room.id))}
            >
              대기실 입장
            </Link>
          ) : (
            <p className={styles.muted}>
              사전 질문은 대기실 입장 후 작성할 수 있어요.
            </p>
          )}
        </div>
      )}
      <div className={styles.row}>
        <h1>내 질문 보관함</h1>
        <RecordPeriodSelect
          months={months}
          onChange={setMonths}
          maxMonths={12}
        />
      </div>
      {archive.isPending && <p role='status'>질문을 불러오고 있어요.</p>}
      {archive.isError && (
        <div role='alert'>
          질문을 불러오지 못했어요.{' '}
          <Button onClick={() => void archive.refetch()}>다시 조회</Button>
        </div>
      )}
      {archive.isSuccess && archive.data.length === 0 && (
        <div className={styles.empty}>
          <Glyph name='questionCard' />
          <p>보관된 질문이 없어요.</p>
          <span>면접관으로 참여하면 직접 만든 질문 카드를 볼 수 있어요.</span>
        </div>
      )}
      {archive.isSuccess &&
        archive.data.map((group) => (
          <QuestionGroup
            key={`${group.roomId}:${group.intervieweeLabel ?? ''}`}
            startsAt={Date.parse(group.startsAt)}
            label={group.intervieweeLabel}
            questions={group.questions}
          />
        ))}
    </>
  );
}

function QuestionGroup({
  startsAt,
  label,
  questions,
}: {
  startsAt: number;
  label?: string;
  questions: (PreparationQuestion & { id?: string })[];
}) {
  const occurrences = new Map<string, number>();
  return (
    <section className={archiveStyles.group}>
      <p className={archiveStyles.date}>
        {recordDate(startsAt).slice(2)} {formatRoomTime(startsAt)}
        {label && ` · ${label}`} · {questions.length}개
      </p>
      {questions.map((item, index) => {
        const content = JSON.stringify([
          item.question,
          item.intent,
          item.answerGuide,
        ]);
        const occurrence = occurrences.get(content) ?? 0;
        occurrences.set(content, occurrence + 1);
        return (
          <details
            className={archiveStyles.card}
            key={item.id ?? `${content}:${occurrence}`}
          >
            <summary className={archiveStyles.summary}>
              <span className={archiveStyles.number}>Q{index + 1}</span>
              <span>{item.question}</span>
              <IconChevronDownLine size={20} aria-hidden />
            </summary>
            {(item.intent || item.answerGuide) && (
              <QuestionAnswer
                intent={item.intent}
                answerGuide={item.answerGuide}
              />
            )}
          </details>
        );
      })}
    </section>
  );
}
