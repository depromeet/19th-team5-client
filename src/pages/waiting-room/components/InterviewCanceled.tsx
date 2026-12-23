import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getMember } from '@/apis/memberApi';
import { listReservations } from '@/apis/reservationApi';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { GNB } from '@/components/common/GNB';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { interviewPaths } from '@/constants/common/paths';
import type {
  InterviewCancelReason,
  RoomParticipant,
} from '@/hooks/waiting-room/roomSnapshot';
import * as summary from '@/pages/interview-room/components/EvaluationSummary.css';
import * as endStyles from '@/pages/interview-room/components/InterviewEndDialog.css';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import * as canceledStyles from './InterviewCanceled.css';
import * as styles from './MemberWaitingRoom.css';

/** 취소 결과는 서버 예약 상태가 확정된 경우에만 면접권 반환을 표시한다. */
export function InterviewCanceled({
  roomId,
  reason,
  role,
}: {
  roomId: string;
  reason?: InterviewCancelReason;
  role?: RoomParticipant['role'];
}) {
  const email = useAuthStore((s) => s.email);
  const result = useQuery(
    {
      queryKey: ['waiting-room', email, roomId, 'cancellation'],
      enabled: !!email && role !== 'INTERVIEWER',
      queryFn: async ({ signal }) => {
        const reservation = (await listReservations(signal)).find(
          (item) => item.room.id === Number(roomId),
        );
        if (reservation?.role !== 'INTERVIEWEE')
          return { confirmed: false, balance: undefined, refunded: false };
        const refunded =
          reservation.status === 'CANCELED' &&
          reservation.cancelReason === 'ROOM_CANCELED';
        const confirmed = refunded || reservation.status === 'NO_SHOW';
        if (!confirmed) return { confirmed, balance: undefined, refunded };
        return {
          confirmed,
          refunded,
          balance: (await getMember(signal)).ticketBalance,
        };
      },
      retry: false,
      refetchInterval: (query) =>
        !query.state.data?.confirmed &&
        query.state.dataUpdateCount + query.state.errorUpdateCount < 5
          ? 1000
          : false,
    },
    queryClient,
  );
  const refunded = result.data?.refunded === true;
  const title =
    reason === 'INSUFFICIENT_PARTICIPANTS'
      ? '이번 면접은 쉬어가요'
      : reason === 'ROLE_EMPTY'
        ? '준비하셨는데 정말 아쉬워요'
        : '면접이 취소되었어요';
  const description =
    reason === 'INSUFFICIENT_PARTICIPANTS'
      ? '최소인원이 모이지 않아 면접이 취소됐어요.'
      : reason === 'ROLE_EMPTY'
        ? '참가자 이탈로 면접이 취소됐어요.'
        : '면접을 진행할 수 없어요.';
  return (
    <main className={styles.room({ finished: true })}>
      {reason !== 'ROLE_EMPTY' && (
        <GNB variant='waiting' labels={gnbLabels.waiting} />
      )}
      <Dialog isOpen className={canceledStyles.dialog}>
        <Dialog.Header className={endStyles.centeredText}>
          {title}
        </Dialog.Header>
        <Dialog.Description className={endStyles.centeredText} role='status'>
          {description}
          {refunded && (
            <>
              <br />쓴 면접권 1장을 돌려드렸어요.
            </>
          )}
        </Dialog.Description>
        {role !== 'INTERVIEWER' && (
          <Dialog.Body>
            <dl className={summary.summary}>
              <div className={summary.row}>
                <dt>돌려받은 면접권</dt>
                <dd
                  className={[
                    summary.reward,
                    refunded ? canceledStyles.returned : undefined,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {refunded
                    ? '+1장'
                    : result.data?.confirmed
                      ? '0장'
                      : result.isFetching
                        ? '확인 중'
                        : '로비에서 확인'}
                </dd>
              </div>
              <div className={summary.row}>
                <dt>잔여 면접권</dt>
                <dd className={summary.reward}>
                  {result.data?.balance !== undefined
                    ? `${result.data.balance}장`
                    : '로비에서 확인'}
                </dd>
              </div>
            </dl>
          </Dialog.Body>
        )}
        <Dialog.Footer>
          <Link
            className={[
              button({ variant: 'dark', size: 'large', display: 'block' }),
              canceledStyles.lobbyLink,
            ].join(' ')}
            to={interviewPaths.lobbyHome}
          >
            로비로 돌아가기
          </Link>
        </Dialog.Footer>
      </Dialog>
    </main>
  );
}
