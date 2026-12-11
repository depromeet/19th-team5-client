import {
  IconCardFill,
  IconClockFill,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/common/Button';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import type { InterviewRole } from '@/types/interview/interview';
import type { InterviewRoom } from '@/types/reservation';
import { formatCountdown } from '@/utils/formatTime';
import {
  canPrepareQuestions,
  formatRoomDate,
  formatRoomTime,
  preparationLeadTime,
  reservationPhase,
  seatsPerRole,
  seoulDayStart,
  waitingRoomLeadTime,
} from '@/utils/reservation';
import { secondsBetween } from '@/utils/time';
import * as styles from '../LobbyPage.css';
import { UpcomingInterviewCard } from './UpcomingInterviewCard';
import * as cardStyles from './UpcomingInterviewCard.css';

type BookedInterviewCardProps = {
  room: InterviewRoom;
  role: InterviewRole;
  now: number;
};

export function BookedInterviewCard({
  room,
  role,
  now,
}: BookedInterviewCardProps) {
  const navigate = useNavigate();
  const phase = reservationPhase(room.startsAt, now);
  const reminder = role === 'interviewee' && phase === 'locked';
  const [collapsed, setCollapsed] = useState<boolean | null>(null);
  const untilStart = secondsBetween(now, room.startsAt);
  if (collapsed ?? reminder) {
    if (role === 'interviewee') {
      return (
        <Button
          className={`${styles.upcoming} ${cardStyles.clockToggle}`}
          aria-label={`예약된 면접 펼치기 · 면접 시작까지 ${formatCountdown(untilStart)}`}
          aria-expanded={false}
          onClick={() => setCollapsed(false)}
        >
          <span className={cardStyles.clockFace} aria-hidden='true'>
            <IconClockFill size={40} />
            <span className={cardStyles.clockBadge}>
              {formatCountdown(untilStart)}
            </span>
          </span>
        </Button>
      );
    }
    return (
      <Button
        className={styles.upcoming}
        variant='secondary'
        aria-expanded={false}
        onClick={() => setCollapsed(false)}
      >
        <IconCardFill size={20} aria-hidden='true' /> 예약된 면접 펼치기
      </Button>
    );
  }
  const open = phase === 'open';
  const preparing = canPrepareQuestions(role, room.startsAt, now);
  const showStartTime = phase !== 'reserved';
  const date =
    seoulDayStart(room.startsAt) === seoulDayStart(now)
      ? '오늘'
      : formatRoomDate(room.startsAt);
  const participation =
    role === 'interviewer' ? '면접관으로 참여' : '면접자로 참여';
  return (
    <UpcomingInterviewCard
      className={styles.upcoming}
      label='예약된 면접'
      title={`${date} ${formatRoomTime(room.startsAt)} · ${room.title}`}
      summary={
        preparing || reminder
          ? `${participation}합니다`
          : `${participation} · 면접자 ${seatsPerRole - room.seats.interviewee} · 면접관 ${seatsPerRole - room.seats.interviewer}`
      }
      countdownLabel={showStartTime ? '면접 시작까지' : '대기실 오픈까지'}
      remainingSeconds={
        showStartTime
          ? untilStart
          : secondsBetween(now, room.startsAt - waitingRoomLeadTime)
      }
      progress={1 - (room.startsAt - now) / preparationLeadTime}
      onClose={() => setCollapsed(true)}
      actions={
        <>
          <Button
            variant='secondary'
            onClick={() => navigate(reservationPaths.room(room.id))}
          >
            {preparing || reminder ? '예약 상세보기' : '예약 보기'}
          </Button>
          {preparing && (
            <Button
              variant={open ? 'secondary' : 'dark'}
              onClick={() => navigate(reservationPaths.questionSheet(room.id))}
            >
              사전 질문지 작성
            </Button>
          )}
          {open && (
            <Button
              onClick={() => navigate(interviewPaths.waitingRoom(room.id))}
            >
              대기실 입장
            </Button>
          )}
        </>
      }
    />
  );
}
