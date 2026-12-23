import type { MemberReservation } from '@/apis/reservationApi';
import type { RoomRole } from '@/apis/roomApi';
import { IconMoingLogo, IconTieWatermark } from '@/assets/icons';
import { Dialog } from '@/components/common/Dialog';
import { isDemoRoom } from '@/constants/demoRoom';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import { formatRoomTime, recordDate } from '@/utils/reservation';
import * as s from './BookingTicket.css';

export function TicketImage({ shortage = false }: { shortage?: boolean }) {
  return (
    <div className={s.illustration} data-shortage={shortage}>
      <svg width='120' height='68' viewBox='0 0 120 68' aria-hidden>
        <path
          fill='currentColor'
          d='M10 0h100a10 10 0 0 1 10 10v12a12 12 0 0 0 0 24v12a10 10 0 0 1-10 10H10A10 10 0 0 1 0 58V46a12 12 0 0 0 0-24V10A10 10 0 0 1 10 0Z'
        />
        <path
          fill='none'
          stroke={shortage ? 'white' : '#8a9bee'}
          opacity={shortage ? 0.2 : 0.35}
          strokeWidth='14'
          d='M15 35Q55 40 60 0M31 0Q18 57 109 60'
        />
        <path
          stroke='white'
          opacity='.8'
          strokeWidth='6'
          strokeLinecap='round'
          strokeDasharray='4 13'
          d='M80 13v42'
        />
      </svg>
    </div>
  );
}

export function BookingConfirmation({
  role,
  startsAt,
}: {
  role: RoomRole;
  startsAt: string;
}) {
  const balance = useTicketBalance();
  const start = Date.parse(startsAt);
  const candidate = role === 'INTERVIEWEE';
  return (
    <>
      <TicketImage />
      <Dialog.Header>
        {candidate ? '면접권 1장이 차감돼요' : '이번엔 내가 면접관이에요'}
      </Dialog.Header>
      <Dialog.Description>
        {recordDate(start).slice(5)} {formatRoomTime(start)} ·{' '}
        {candidate ? '면접자' : '면접관'}
        {balance !== undefined && ` · 보유 면접권 ${balance}장`}
      </Dialog.Description>
      <Dialog.Body className={s.info}>
        <dl className={s.facts}>
          <dt>취소 가능 시간</dt>
          <dd>면접 1시간 전까지</dd>
        </dl>
      </Dialog.Body>
    </>
  );
}

export function BookingTicket({ receipt }: { receipt: MemberReservation }) {
  const { room, waitingRoomOpensAt, role } = receipt;
  const start = Date.parse(room.startsAt);
  return (
    <article className={s.pass} aria-label={`${room.title} 면접 출입증`}>
      <IconTieWatermark className={s.watermark} aria-hidden />
      <IconMoingLogo className={s.logo} width={47} height={15} aria-hidden />
      <time dateTime={room.startsAt} className={s.time}>
        {recordDate(start).slice(5)} {formatRoomTime(start)}
      </time>
      <span className={s.subtitle}>
        {room.title} · {role === 'INTERVIEWER' ? '면접관으로' : '면접자로'} 참여
      </span>
      <div className={s.entry}>
        <span>대기실 입장시간</span>
        <span>
          {isDemoRoom(room.id)
            ? '지금 입장 가능'
            : `${formatRoomTime(Date.parse(waitingRoomOpensAt))}부터`}
        </span>
      </div>
    </article>
  );
}
