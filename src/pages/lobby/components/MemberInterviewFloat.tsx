import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { MemberReservation } from '@/apis/reservationApi';
import { Button } from '@/components/common/Button';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
} from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  preparationLeadTime,
} from '@/utils/reservation';
import { secondsBetween } from '@/utils/time';
import * as styles from '../LobbyPage.css';
import { EmptyInterviewCard } from './EmptyInterviewCard';
import { UpcomingInterviewCard } from './UpcomingInterviewCard';

type Props = {
  booking?: MemberReservation;
  now: number;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  book: () => void;
};

export function MemberInterviewFloat({
  booking,
  now,
  loading,
  failed,
  retry,
  book,
}: Props) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const start = booking ? Date.parse(booking.room.startsAt) : 0;
  const demo = !!booking && isDemoRoom(booking.room.id);
  const entry =
    !!booking && (demo || now >= Date.parse(booking.waitingRoomOpensAt));
  const interviewer = booking?.role === 'INTERVIEWER';
  const prepare = interviewer && canPrepareQuestions('interviewer', start, now);
  const action = booking
    ? [booking.id, entry, prepare && !entry].join('/')
    : 'empty';
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  if (!loading && !failed && lastAction !== action) {
    setLastAction(action);
    setUnread(lastAction !== null && !open);
  }
  return (
    <div className={styles.float} data-tour='interview'>
      {!open ? (
        <button
          type='button'
          className={styles.clock}
          aria-label={
            unread ? '예약된 면접 펼치기 · 새 동작' : '예약된 면접 펼치기'
          }
          aria-expanded={false}
          onClick={() => {
            setUnread(false);
            setOpen(true);
          }}
        >
          <svg width='26' height='26' viewBox='0 0 24 24' aria-hidden='true'>
            <circle cx='12' cy='12' r='10' fill='white' />
            <path
              d='M12 6v6l4 3'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
              strokeLinecap='round'
            />
          </svg>
          {unread ? (
            <span className={styles.badge} aria-hidden='true' />
          ) : start > now ? (
            <span className={styles.badge}>{formatRoomTime(start)}</span>
          ) : null}
        </button>
      ) : failed || loading ? (
        <div className={styles.status}>
          <p role='status'>
            {failed
              ? '예약 일정을 불러오지 못했어요.'
              : '예약 일정을 확인하고 있어요.'}
          </p>
          {failed && <Button onClick={retry}>다시 시도</Button>}
          <Button variant='ghost' onClick={() => setOpen(false)}>
            닫기
          </Button>
        </div>
      ) : !booking ? (
        <EmptyInterviewCard
          bookingTo={reservationPaths.rooms}
          onBook={book}
          onClose={() => setOpen(false)}
        />
      ) : (
        <UpcomingInterviewCard
          label='예약된 면접'
          title={
            demo
              ? booking.room.title
              : formatRoomDate(start) +
                ' ' +
                formatRoomTime(start) +
                ' · ' +
                booking.room.title
          }
          summary={
            entry
              ? '지금 대기실로 입장 가능합니다'
              : interviewer
                ? '면접관으로 참여합니다'
                : '면접자로 참여합니다'
          }
          countdownLabel='면접 시작까지'
          hideCountdown={demo}
          remainingSeconds={Math.max(0, secondsBetween(now, start))}
          progress={1 - (start - now) / preparationLeadTime}
          onClose={() => setOpen(false)}
          actions={
            <>
              {(!entry || interviewer) && (
                <Button
                  variant='secondary'
                  onClick={() => navigate(myPagePaths.schedule)}
                >
                  예약 상세보기
                </Button>
              )}
              {entry ? (
                <Button
                  onClick={() =>
                    navigate(
                      interviewPaths.waitingRoom(String(booking.room.id)),
                    )
                  }
                >
                  대기실 입장
                </Button>
              ) : (
                prepare && (
                  <Button
                    onClick={() =>
                      navigate(
                        reservationPaths.room(String(booking.room.id)) +
                          '/preparation',
                      )
                    }
                  >
                    사전질문 작성
                  </Button>
                )
              )}
            </>
          }
        />
      )}
    </div>
  );
}
