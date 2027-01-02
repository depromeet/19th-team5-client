import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { getEvaluationStatus } from '@/apis/reviewApi';
import interviewCompleteGif from '@/assets/gifs/interviewComplete.gif';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { centeredText } from '@/components/common/Dialog.css';
import { FloatingError } from '@/components/common/ReadError';
import { InterviewSummary } from '@/components/interview/InterviewSummary';
import { interviewPaths, myPagePaths } from '@/constants/common/paths';
import { isDemoRoom } from '@/constants/demoRoom';
import { useNow } from '@/hooks/common/useNow';
import * as styles from '@/pages/interview-room/components/InterviewEndDialog.css';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { formatCountdown } from '@/utils/formatTime';
import * as endStyles from './InterviewerEnd.css';

export function InterviewerEnd({
  roomId,
  free,
}: {
  roomId: string;
  free: boolean;
}) {
  const demo = !free && isDemoRoom(roomId);
  const email = useAuthStore((s) => s.email);
  const status = useQuery(
    {
      queryKey: ['review', email, 'evaluations', roomId],
      enabled: !demo && !!email,

      queryFn: ({ signal }) => getEvaluationStatus(roomId, signal),
    },
    queryClient,
  );
  const failures = failedReads(status);
  const now = useNow();
  const end = Date.parse(status.data?.deadline ?? '');
  return (
    <Dialog isOpen>
      <img className={styles.illustration} src={interviewCompleteGif} alt='' />
      <Dialog.Header className={centeredText}>
        수고했어요, 면접 끝!
      </Dialog.Header>
      <Dialog.Description className={centeredText}>
        {demo ? (
          '시연 면접이 끝났어요.'
        ) : (
          <>
            면접 당일 23:59까지 마이페이지에서 피드백을 이어서 작성할 수 있어요.
            {/* 자유방은 평가표를 내도 면접권을 주지 않는다(정책 RSV-12). */}
            {!free && (
              <>
                <br />
                기한 내에 제출하지 않으면 면접권을 받을 수 없어요.
              </>
            )}
          </>
        )}
      </Dialog.Description>
      {!demo && (
        <Dialog.Body>
          {failures.length ? (
            <FloatingError
              queries={failures}
              title='평가표 마감을 확인하지 못했어요.'
            />
          ) : (
            <InterviewSummary
              rows={[
                {
                  label: '평가표 마감',
                  tone: 'deadline',
                  value: Number.isFinite(end)
                    ? formatCountdown(
                        Math.max(0, Math.ceil((end - now) / 1000)),
                      )
                    : status.isPending
                      ? '확인 중'
                      : '평가 화면에서 확인',
                },
                ...(free
                  ? []
                  : [{ label: '면접권', value: '평가표를 내면 +1장' }]),
              ]}
            />
          )}
        </Dialog.Body>
      )}
      <Dialog.Footer>
        {demo ? (
          <Link
            className={[
              button({ size: 'large', display: 'block' }),
              endStyles.link,
            ].join(' ')}
            to={myPagePaths.schedule}
          >
            내 예약으로 나가기
          </Link>
        ) : (
          <Link
            className={[
              button({ variant: 'dark', size: 'large', display: 'block' }),
              endStyles.link,
            ].join(' ')}
            to={`${interviewPaths.writeReview}?roomId=${roomId}`}
          >
            평가표 작성하기
          </Link>
        )}
      </Dialog.Footer>
    </Dialog>
  );
}
