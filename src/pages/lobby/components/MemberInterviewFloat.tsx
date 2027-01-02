import { IconClockFill } from '@karrotmarket/react-monochrome-icon';
import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { MemberReservation } from '@/apis/reservationApi';
import { Button } from '@/components/common/Button';
import { FloatingButton } from '@/components/common/FloatingButton';
import { interviewPaths, myPagePaths } from '@/constants/common/paths';
import { memberBookingState } from '@/utils/memberBooking';
import {
  formatRoomDate,
  formatRoomTime,
  preparationLeadTime,
} from '@/utils/reservation';
import { secondsBetween } from '@/utils/time';
import * as styles from '../LobbyPage.css';
import { EmptyInterviewCard } from './EmptyInterviewCard';
import { UpcomingInterviewCard } from './UpcomingInterviewCard';

type Props = {
  failures: UseQueryResult[];
  booking?: MemberReservation;
  now: number;
  loading: boolean;
  book: () => void;
};

export function MemberInterviewFloat({
  failures,
  booking,
  now,
  loading,
  book,
}: Props) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const state = booking ? memberBookingState(booking, now) : undefined;
  const start = state?.start;
  const opens = state?.opens;
  const entry = !!state?.canEnter;
  const target = entry ? state?.interviewStart : opens;
  const duration =
    entry && target !== undefined && opens !== undefined
      ? target - opens
      : preparationLeadTime;
  const action = booking
    ? [booking.id, entry, state?.entryLabel].join('/')
    : 'empty';
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  if (!loading && lastAction !== action) {
    setLastAction(action);
    setUnread(lastAction !== null && !open);
  }
  return (
    <div className={styles.float}>
      {!open ? (
        <FloatingButton
          className={styles.clock}
          tone='primary'
          icon={<IconClockFill size={44} aria-hidden='true' />}
          badge={
            failures.length
              ? '!'
              : unread ||
                (start !== undefined && start > now
                  ? formatRoomTime(start)
                  : false)
          }
          aria-label={
            failures.length
              ? '예약된 면접 펼치기 · 조회 실패'
              : unread
                ? '예약된 면접 펼치기 · 새 동작'
                : '예약된 면접 펼치기'
          }
          aria-expanded={false}
          onClick={() => {
            setUnread(false);
            setOpen(true);
          }}
        />
      ) : failures.length ? (
        <EmptyInterviewCard
          failures={failures}
          onBook={book}
          onClose={() => setOpen(false)}
        />
      ) : loading ? (
        <div className={styles.status}>
          <p role='status'>예약 일정을 확인하고 있어요.</p>
          <Button variant='ghost' onClick={() => setOpen(false)}>
            닫기
          </Button>
        </div>
      ) : !booking ? (
        <EmptyInterviewCard onBook={book} onClose={() => setOpen(false)} />
      ) : (
        <UpcomingInterviewCard
          label='예약된 면접'
          title={
            state?.free || state?.demo || start === undefined
              ? booking.room.title
              : (formatRoomDate(start) === formatRoomDate(now)
                  ? '오늘'
                  : formatRoomDate(start)) +
                ' ' +
                formatRoomTime(start) +
                ' · ' +
                booking.room.title
          }
          summary={
            entry
              ? state?.inProgress
                ? '지금 면접방에 입장 가능합니다'
                : '지금 대기실로 입장 가능합니다'
              : booking.role === 'INTERVIEWER'
                ? '면접관으로 참여합니다'
                : '면접자로 참여합니다'
          }
          countdownLabel={entry ? '면접 시작까지' : '대기실 이동까지'}
          hideCountdown={
            state?.free || state?.demo || target === undefined || target <= now
          }
          remainingSeconds={secondsBetween(now, target ?? now)}
          progress={1 - ((target ?? now) - now) / Math.max(1, duration)}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button
                variant='secondary'
                onClick={() => navigate(myPagePaths.schedule)}
              >
                예약 상세보기
              </Button>

              <Button
                variant='dark'
                disabled={!entry}
                onClick={() =>
                  navigate(interviewPaths.waitingRoom(String(booking.room.id)))
                }
              >
                {state?.entryLabel ?? '대기실 입장'}
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}
