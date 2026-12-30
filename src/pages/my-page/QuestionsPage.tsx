import { IconChevronDownLine } from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import type { PreparationQuestion } from '@/apis/preparationApi';
import { getQuestionArchive } from '@/apis/questionArchiveApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Glyph } from '@/components/common/Glyph';
import { interviewPaths } from '@/constants/common/paths';
import { useNow } from '@/hooks/common/useNow';
import { useMemberReservations } from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import {
  activeMemberBookings,
  memberBookingState,
  roomTimestamp,
} from '@/utils/memberBooking';
import {
  formatRoomDate,
  formatRoomTime,
  recordDate,
} from '@/utils/reservation';
import { QuestionAnswer } from './components/QuestionAnswer';
import { RecordPeriodSelect } from './components/RecordPeriodSelect';
import * as styles from './MyPage.css';
import * as archiveStyles from './QuestionsPage.css';

const preparationTimeNotice = '사전 질문은 대기실 입장 후 작성할 수 있어요.';

export function QuestionsPage() {
  return (
    <section className={archiveStyles.panel}>
      <MemberQuestions />
    </section>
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
  const reservations = useMemberReservations(true);
  const now = useNow();
  const next = reservations.isSuccess
    ? activeMemberBookings(reservations.data, now).find(
        (item) => memberBookingState(item, now).canPrepare,
      )
    : undefined;
  const state = next ? memberBookingState(next, now) : undefined;
  return (
    <>
      {next && (
        <div className={styles.banner}>
          <h2>
            {state?.free
              ? '자유방'
              : state?.start !== undefined
                ? `${formatRoomDate(state.start)} ${formatRoomTime(state.start)}`
                : ''}{' '}
            · {next.room.title} · 면접관
          </h2>
          {state?.canEnter ? (
            <Link
              className={button()}
              to={interviewPaths.waitingRoom(String(next.room.id))}
            >
              {state.entryLabel}
            </Link>
          ) : (
            <p className={styles.muted}>{preparationTimeNotice}</p>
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
            startsAt={roomTimestamp(group.startsAt)}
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
  startsAt: number | undefined;
  label?: string;
  questions: (PreparationQuestion & { id?: string })[];
}) {
  const occurrences = new Map<string, number>();
  return (
    <section className={archiveStyles.group}>
      <p className={archiveStyles.date}>
        {startsAt === undefined
          ? '자유방'
          : `${recordDate(startsAt).slice(2)} ${formatRoomTime(startsAt)}`}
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
