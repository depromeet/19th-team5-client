import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getEvaluationStatus } from '@/apis/reviewApi';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { interviewPaths, reservationPaths } from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import { useNow } from '@/hooks/common/useNow';
import * as summary from '@/pages/interview-room/components/EvaluationSummary.css';
import * as styles from '@/pages/interview-room/components/InterviewEndDialog.css';
import { queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { Avatar } from '@/types/signup';
import { formatTime } from '@/utils/formatTime';

export function InterviewerEnd({
  roomId,
  avatar,
}: {
  roomId: string;
  avatar: Avatar;
}) {
  const demo = isDemoRoom(roomId);
  const email = useAuthStore((s) => s.email);
  const status = useQuery(
    {
      queryKey: ['review', email, 'evaluations', roomId],
      enabled: !demo && !!email,
      retry: false,
      queryFn: ({ signal }) => getEvaluationStatus(roomId, signal),
    },
    queryClient,
  );
  const now = useNow();
  const end = Date.parse(status.data?.deadline ?? '');
  return (
    <Dialog isOpen>
      <div className={styles.avatar}>
        <img
          className={styles.avatarImage}
          src={getCharacterPortrait('interviewer', avatar)}
          alt=''
        />
      </div>
      <Dialog.Header className={styles.centeredText}>
        수고했어요, 면접 끝!
      </Dialog.Header>
      <Dialog.Description className={styles.centeredText}>
        {demo
          ? '시연 면접이 끝났어요.'
          : '마감 전까지 면접자 평가표를 남겨 주세요.'}
      </Dialog.Description>
      {!demo && (
        <Dialog.Body>
          <dl className={summary.summary}>
            <div className={summary.row}>
              <dt>평가표 마감</dt>
              <dd className={summary.deadline}>
                {Number.isFinite(end)
                  ? formatTime(Math.max(0, Math.ceil((end - now) / 1000)))
                  : status.isPending
                    ? '확인 중'
                    : '평가 화면에서 확인'}
              </dd>
            </div>
            <div className={summary.row}>
              <dt>면접권</dt>
              <dd className={summary.reward}>평가표를 내면 +1장</dd>
            </div>
          </dl>
        </Dialog.Body>
      )}
      <Dialog.Footer>
        {demo ? (
          <Link
            className={button({ size: 'large', display: 'block' })}
            to={reservationPaths.mine}
          >
            내 예약으로 나가기
          </Link>
        ) : (
          <Link
            className={button({ size: 'large', display: 'block' })}
            to={`${interviewPaths.writeReview}?roomId=${roomId}`}
          >
            평가표 작성하기
          </Link>
        )}
      </Dialog.Footer>
    </Dialog>
  );
}
