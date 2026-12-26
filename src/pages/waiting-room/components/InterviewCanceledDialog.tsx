import { useEffect } from 'react';
import { Link } from 'react-router';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { interviewPaths } from '@/constants/common/paths';
import { useCurrentMember } from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import * as styles from './InterviewCanceledDialog.css';

/** 서버가 알려 주는 취소 사유별 안내. 면접자에게는 돌려받은 면접권을 함께 알린다. */
const reasons: Record<
  string,
  { cause: string; interviewee: string; interviewer?: string }
> = {
  // 진행 중 면접자나 면접관이 모두 나갔을 때(INT-11)
  ROLE_EMPTY: {
    cause: '한 분이 먼저 나가서 면접이 취소됐어요.',
    interviewee:
      '나간 분께는 경고가 주어지고, 쓴 면접권 1장은 바로 돌려드렸어요.',
    interviewer: '나간 분께는 경고가 주어져요.',
  },
  // 노쇼 판정 시각에 인원이 모자랐을 때(INT-04)
  INSUFFICIENT_PARTICIPANTS: {
    cause: '참가 인원이 모자라 면접이 취소됐어요.',
    interviewee: '쓴 면접권 1장은 바로 돌려드렸어요.',
  },
};

/** 면접이 취소되면 사유를 알리고 로비로 돌려보낸다. 닫을 수 없다. */
export function InterviewCanceledDialog({
  reason,
  isInterviewee,
}: {
  reason?: string;
  isInterviewee: boolean;
}) {
  const email = useAuthStore((s) => s.email);
  const known = reason ? reasons[reason] : undefined;
  const refunded = isInterviewee && !!known;
  // 서버가 돌려준 면접권이 반영되도록 보유 면접권을 다시 읽는다.
  useEffect(() => {
    if (refunded)
      void queryClient.invalidateQueries({
        queryKey: ['ticket-balance', email],
      });
  }, [refunded, email]);
  const balance = useCurrentMember()?.ticketBalance;
  const detail =
    known && (isInterviewee ? known.interviewee : known.interviewer);
  return (
    <Dialog isOpen>
      <Dialog.Header className={styles.centeredText}>
        준비하셨는데 정말 아쉬워요
      </Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        {known?.cause ?? '면접이 취소됐어요.'}
        {detail && (
          <>
            <br />
            {detail}
          </>
        )}
      </Dialog.Description>
      {refunded && (
        <Dialog.Body>
          <dl className={styles.tickets}>
            <div className={styles.row}>
              <dt>돌려받은 면접권</dt>
              <dd className={styles.refund}>+1장</dd>
            </div>
            {balance !== undefined && (
              <div className={styles.row}>
                <dt>지금 면접권</dt>
                <dd className={styles.balance}>{balance}장</dd>
              </div>
            )}
          </dl>
        </Dialog.Body>
      )}
      <Dialog.Footer>
        <Link
          className={[
            button({ variant: 'dark', size: 'large', display: 'block' }),
            styles.action,
          ].join(' ')}
          to={interviewPaths.lobbyHome}
          replace
        >
          로비로 돌아가기
        </Link>
      </Dialog.Footer>
    </Dialog>
  );
}
