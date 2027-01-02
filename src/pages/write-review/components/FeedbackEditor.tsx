import { Fragment } from 'react';
import { Button } from '@/components/common/Button';
import { ErrorToast } from '@/components/common/ErrorToast';
import { PageHeading } from '@/components/review/PageHeading';
import * as styles from '@/components/review/ReviewLayout.css';
import type { FeedbackApi, InterviewFeedback } from '@/types/review';
import * as feedbackStyles from '../FeedbackPage.css';
import { useFeedbackEditor } from '../hooks/useFeedbackEditor';
import { FeedbackCompleteDialog } from './FeedbackCompleteDialog';
import { FeedbackExitDialog } from './FeedbackExitDialog';
import { FeedbackIntervieweeSection } from './FeedbackIntervieweeSection';
import { FeedbackSubmitDialog } from './FeedbackSubmitDialog';
import { FeedbackSummary } from './FeedbackSummary';

/** 면접관이 맡은 면접자 전원의 평가표를 한 화면에서 쓰고 한 번에 제출한다. */
export function FeedbackEditor({
  sheet,
  api,
}: {
  sheet: InterviewFeedback;
  api: FeedbackApi;
}) {
  const editor = useFeedbackEditor(sheet, api);
  const { dialog, notice } = editor;

  return (
    <main className={styles.layout}>
      <article className={styles.sheet} ref={editor.sheetRef}>
        <PageHeading title='오늘의 면접자, 어땠나요?'>
          점수 대신 키워드로 전해요. 피드백은 해당 면접자만 볼 수 있어요.
        </PageHeading>
        <div className={feedbackStyles.interviewees}>
          {sheet.interviewees.map((interviewee, index) => (
            <Fragment key={interviewee.id}>
              {index > 0 && <hr className={styles.divider} />}
              <FeedbackIntervieweeSection
                interviewee={interviewee}
                draft={editor.drafts[interviewee.id]}
                check={editor.checks[interviewee.id]}
                keywords={sheet.keywords}
                attempted={editor.attempted}
                submitted={editor.submittedIds.has(interviewee.id)}
                failed={editor.failedIds.has(interviewee.id)}
                disabled={editor.expired || editor.busy}
                onChange={(draft) => editor.edit(interviewee.id, draft)}
              />
            </Fragment>
          ))}
        </div>
      </article>
      <aside className={styles.side}>
        <FeedbackSummary
          sheet={sheet}
          store={editor.store}
          completeCount={editor.completeCount}
        />
        <div className={styles.card}>
          <Button variant='secondary' size='large' onClick={editor.goToLobby}>
            로비로 돌아가기
          </Button>
          <Button
            variant='dark'
            size='large'
            disabled={
              editor.expired || editor.busy || editor.pendingCount === 0
            }
            onClick={editor.requestSubmit}
          >
            {editor.busy
              ? '제출하는 중'
              : editor.pendingCount === 0
                ? '제출 완료'
                : '제출하기'}
          </Button>
          {notice &&
            (notice.tone === 'error' ? (
              <ErrorToast>{notice.text}</ErrorToast>
            ) : (
              <p role='status' className={styles.status}>
                {notice.text}
              </p>
            ))}
        </div>
      </aside>
      {(editor.showExpired || editor.leaveRequested) && (
        <FeedbackExitDialog
          expired={editor.showExpired}
          onContinue={editor.continueWriting}
          onLeave={
            editor.showExpired ? editor.leaveToLobby : editor.proceedLeaving
          }
        />
      )}
      {dialog && dialog.type !== 'complete' && !editor.leaveRequested && (
        <FeedbackSubmitDialog
          dialog={dialog}
          onClose={editor.closeDialog}
          onSubmit={editor.submitAll}
        />
      )}
      {dialog?.type === 'complete' && (
        <FeedbackCompleteDialog
          ticketGranted={dialog.ticketGranted}
          ticketBalance={dialog.ticketBalance}
          onLeave={editor.leaveToLobby}
        />
      )}
    </main>
  );
}
