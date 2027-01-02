import {
  IconThumbUpFill,
  IconThumbUpLine,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import type { ResultInterviewer } from '@/apis/reviewApi';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { ErrorToast } from '@/components/common/ErrorToast';
import { Tabs } from '@/components/common/Tabs';
import * as styles from '@/components/review/ReviewLayout.css';
import { useTabNavigation } from '@/hooks/common/useTabNavigation';
import {
  interviewerImage,
  interviewerName,
  toReceivedKeyword,
} from '@/utils/receivedResult';
import * as resultStyles from '../ReceivedReviewPage.css';
import { KeywordList } from './ResultKeywords';

export type LikeHandler = (
  interviewer: ResultInterviewer,
  liked: boolean,
) => Promise<void>;

type LikeStatus = 'pending' | 'send-error' | 'remove-error';

/** 면접관별로 받은 키워드와 한 줄 평을 탭으로 나눠 보여 준다(EVL-03). */
export function ResultFeedback({
  interviewers,
  onLike,
}: {
  interviewers: ResultInterviewer[];
  onLike: LikeHandler;
}) {
  const [selected, select] = useState(0);
  const [likeStatuses, setLikeStatuses] = useState<
    Partial<Record<number, LikeStatus>>
  >({});
  const getTabProps = useTabNavigation(interviewers.length, select);
  const index = interviewers[selected] ? selected : 0;
  const active = interviewers[index];

  async function toggleLike(interviewer: ResultInterviewer) {
    const { interviewerId, liked } = interviewer;
    if (likeStatuses[interviewerId] === 'pending') return;
    setLikeStatuses((current) => ({ ...current, [interviewerId]: 'pending' }));
    let status: LikeStatus | undefined;
    try {
      await onLike(interviewer, !liked);
    } catch {
      status = liked ? 'remove-error' : 'send-error';
    }
    setLikeStatuses((current) => ({ ...current, [interviewerId]: status }));
  }

  if (!active)
    return (
      <section className={resultStyles.section}>
        <h2 className={resultStyles.sectionTitle}>받은 피드백</h2>
        <p className={styles.note}>
          평가표를 낸 면접관이 없어 받은 피드백이 없어요.
        </p>
      </section>
    );
  const tabs = interviewers.length > 1;
  return (
    <>
      {tabs && (
        <Tabs size='medium' aria-label='면접관별 피드백'>
          {interviewers.map(({ interviewerId }, i) => (
            <Tabs.Item
              key={interviewerId}
              id={`result-tab-${i}`}
              aria-controls='result-panel'
              {...getTabProps(i, index === i)}
            >
              면접관 {i + 1}
            </Tabs.Item>
          ))}
        </Tabs>
      )}
      <div
        id='result-panel'
        className={resultStyles.panel}
        {...(tabs && {
          role: 'tabpanel',
          'aria-labelledby': `result-tab-${index}`,
        })}
      >
        <section className={resultStyles.section}>
          <h2 className={resultStyles.sectionTitle}>받은 피드백</h2>
          <KeywordList keywords={active.keywords.map(toReceivedKeyword)} />
        </section>
        <InterviewerReview
          interviewer={active}
          order={index + 1}
          likeStatus={likeStatuses[active.interviewerId]}
          onToggleLike={() => void toggleLike(active)}
        />
      </div>
    </>
  );
}

function InterviewerReview({
  interviewer,
  order,
  likeStatus,
  onToggleLike,
}: {
  interviewer: ResultInterviewer;
  order: number;
  likeStatus?: LikeStatus;
  onToggleLike: () => void;
}) {
  const { liked, comment } = interviewer;
  // 탈퇴한 면접관에게는 좋아요를 보낼 수 없다(서버 404).
  const likable = interviewer.nickname !== null;

  return (
    <section className={resultStyles.section}>
      {/* 한 줄 평이 없으면 면접관과 좋아요만 보여 준다(13-1). */}
      <h2 className={resultStyles.sectionTitle}>
        {comment ? '한 줄 평' : '면접관 평가'}
      </h2>
      <div className={resultStyles.interviewer}>
        <div className={resultStyles.profileRow}>
          <div className={resultStyles.profile}>
            <Avatar
              className={resultStyles.avatar}
              imageUrl={interviewerImage(interviewer)}
            />
            <div className={resultStyles.profileText}>
              <strong className={resultStyles.profileName}>
                {interviewerName(interviewer)}
              </strong>
              <span className={resultStyles.profileRole}>면접관 {order}</span>
            </div>
          </div>
          {likable && (
            <Button
              className={resultStyles.likeButton}
              variant={liked ? 'tinted' : 'outline'}
              size='small'
              aria-pressed={liked}
              disabled={likeStatus === 'pending'}
              onClick={onToggleLike}
            >
              {liked ? (
                <IconThumbUpFill size={16} aria-hidden />
              ) : (
                <IconThumbUpLine size={16} aria-hidden />
              )}
              좋아요 보내기
            </Button>
          )}
        </div>
        {comment && <p className={resultStyles.comment}>{comment}</p>}
      </div>
      {(likeStatus === 'send-error' || likeStatus === 'remove-error') && (
        <ErrorToast>
          {likeStatus === 'remove-error'
            ? '좋아요를 거두지 못했어요. 다시 시도해 주세요.'
            : '좋아요를 보내지 못했어요. 다시 시도해 주세요.'}
        </ErrorToast>
      )}
    </section>
  );
}
