import { IconClockFill } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { MemberReservation } from '@/apis/reservationApi';
import { Button } from '@/components/common/Button';
import { FloatingButton } from '@/components/common/FloatingButton';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
} from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import {
  formatRoomDate,
  formatRoomTime,
  memberWaitingRoomDuration,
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
  const opens = booking ? Date.parse(booking.waitingRoomOpensAt) : 0;
  const entry = demo || now >= opens;
  // RSV-05 기준으로 예약 시각부터 준비 20분 후 면접이 시작된다.
  const target = entry ? start + memberWaitingRoomDuration : opens;
  const duration = entry ? target - opens : preparationLeadTime;
  const action = booking ? [booking.id, entry].join('/') : 'empty';
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  if (!loading && !failed && lastAction !== action) {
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
          badge={unread || (start > now ? formatRoomTime(start) : false)}
          aria-label={
            unread ? '예약된 면접 펼치기 · 새 동작' : '예약된 면접 펼치기'
          }
          aria-expanded={false}
          onClick={() => {
            setUnread(false);
            setOpen(true);
          }}
        />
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
              ? '지금 대기실로 입장 가능합니다'
              : booking.role === 'INTERVIEWER'
                ? '면접관으로 참여합니다'
                : '면접자로 참여합니다'
          }
          countdownLabel={entry ? '면접 시작까지' : '대기실 이동까지'}
          hideCountdown={demo || target <= now}
          remainingSeconds={secondsBetween(now, target)}
          progress={1 - (target - now) / Math.max(1, duration)}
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
                대기실 입장
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}
