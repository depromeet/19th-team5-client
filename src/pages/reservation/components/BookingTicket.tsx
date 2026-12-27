import type { MemberReservation } from '@/apis/reservationApi';
import type { RoomRole } from '@/apis/roomApi';
import {
  IconMoingLogo,
  IconTicketBlack,
  IconTicketRed,
  IconTieWatermark,
} from '@/assets/icons';
import { Dialog } from '@/components/common/Dialog';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import { isLegacyDemo, isOnDemand, roomTimestamp } from '@/utils/memberBooking';
import { formatRoomTime, recordDate } from '@/utils/reservation';
import * as s from './BookingTicket.css';

export function TicketImage({ shortage = false }: { shortage?: boolean }) {
  return (
    <div className={s.illustration} data-shortage={shortage}>
      {shortage ? (
        <IconTicketRed aria-hidden />
      ) : (
        <IconTicketBlack aria-hidden />
      )}
    </div>
  );
}

export function BookingConfirmation({
  role,
  startsAt,
  free,
}: {
  role: RoomRole;
  startsAt: string | null;
  free: boolean;
}) {
  const balance = useTicketBalance();
  const start = roomTimestamp(startsAt);
  const candidate = role === 'INTERVIEWEE';
  return (
    <>
      <TicketImage />
      <Dialog.Header>
        {candidate
          ? free
            ? '면접권 없이 참여해요'
            : '면접권 1장이 차감돼요'
          : '이번엔 내가 면접관이에요'}
      </Dialog.Header>
      <Dialog.Description>
        {free
          ? '자유방'
          : start !== undefined
            ? `${recordDate(start).slice(5)} ${formatRoomTime(start)}`
            : '–'}{' '}
        · {candidate ? '면접자' : '면접관'}
        {balance !== undefined && ` · 보유 면접권 ${balance}장`}
      </Dialog.Description>
      <Dialog.Body className={s.info}>
        <dl className={s.facts}>
          <dt>취소 가능 시간</dt>
          <dd>{free ? '면접 시작 전까지' : '면접 1시간 전까지'}</dd>
        </dl>
      </Dialog.Body>
    </>
  );
}

export function BookingTicket({ receipt }: { receipt: MemberReservation }) {
  const { room, waitingRoomOpensAt, role } = receipt;
  const start = roomTimestamp(room.startsAt);
  const free = isOnDemand(room);
  return (
    <article className={s.pass} aria-label={`${room.title} 면접 출입증`}>
      <IconTieWatermark className={s.watermark} aria-hidden />
      <IconMoingLogo className={s.logo} width={47} height={15} aria-hidden />
      <time dateTime={room.startsAt ?? undefined} className={s.time}>
        {free
          ? '자유방'
          : start !== undefined
            ? `${recordDate(start).slice(5)} ${formatRoomTime(start)}`
            : '–'}
      </time>
      <span className={s.subtitle}>
        {room.title} · {role === 'INTERVIEWER' ? '면접관으로' : '면접자로'} 참여
      </span>
      <div className={s.entry}>
        <span>대기실 입장시간</span>
        <span>
          {free || isLegacyDemo(room)
            ? '지금 입장 가능'
            : `${formatRoomTime(roomTimestamp(waitingRoomOpensAt) ?? 0)}부터`}
        </span>
      </div>
    </article>
  );
}
