import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getMember } from '@/apis/memberApi';
import { listReservations } from '@/apis/reservationApi';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { centeredText } from '@/components/common/Dialog.css';
import { GNB } from '@/components/common/GNB';
import { FloatingError } from '@/components/common/ReadError';
import { InterviewSummary } from '@/components/interview/InterviewSummary';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { interviewPaths } from '@/constants/common/paths';
import type {
  InterviewCancelReason,
  RoomParticipant,
} from '@/hooks/waiting-room/roomSnapshot';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { allowLobbyExit } from '@/utils/interviewRoomMiddleware';
import { isOnDemand } from '@/utils/memberBooking';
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
        // 같은 방을 취소 후 다시 예약했을 수 있으므로 최신 예약 id(서버 정렬의 마지막)를 사용한다.
        const reservation = (await listReservations(signal)).findLast(
          (item) => item.room.id === Number(roomId),
        );
        if (reservation && isOnDemand(reservation.room))
          return {
            confirmed: true,
            balance: undefined,
            refunded: false,
            free: true,
          };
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
  const failures = failedReads(result);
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
        <Dialog.Header className={centeredText}>{title}</Dialog.Header>
        <Dialog.Description className={centeredText} role='status'>
          {description}
          {refunded && (
            <>
              <br />쓴 면접권 1장을 돌려드렸어요.
            </>
          )}
        </Dialog.Description>
        {role !== 'INTERVIEWER' && !result.data?.free && (
          <Dialog.Body>
            {failures.length ? (
              <FloatingError
                queries={failures}
                title='면접 취소 내역을 불러오지 못했어요.'
              />
            ) : (
              <InterviewSummary
                rows={[
                  {
                    label: '돌려받은 면접권',
                    tone: refunded ? 'returned' : 'reward',
                    value: refunded
                      ? '+1장'
                      : result.data?.confirmed
                        ? '0장'
                        : result.isFetching
                          ? '확인 중'
                          : '로비에서 확인',
                  },
                  {
                    label: '잔여 면접권',
                    value:
                      result.data?.balance !== undefined
                        ? `${result.data.balance}장`
                        : '로비에서 확인',
                  },
                ]}
              />
            )}
          </Dialog.Body>
        )}
        <Dialog.Footer>
          <Link
            className={[
              button({ variant: 'dark', size: 'large', display: 'block' }),
              canceledStyles.lobbyLink,
            ].join(' ')}
            to={interviewPaths.lobbyHome}
            onClick={allowLobbyExit}
          >
            로비로 돌아가기
          </Link>
        </Dialog.Footer>
      </Dialog>
    </main>
  );
}
