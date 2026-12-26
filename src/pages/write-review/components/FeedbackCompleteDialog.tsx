import { IconTicketBlack } from '@/assets/icons';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import * as styles from '@/components/review/ReviewLayout.css';
import * as feedbackStyles from '../FeedbackPage.css';

/**
 * 맡은 평가표를 모두 냈을 때. 이번 제출로 면접권을 받았으면 지급 내역을 보여 준다(TKT-03).
 * 자유방처럼 보상이 없거나 이전에 이미 받은 경우에는 제출 완료만 알린다.
 */
export function FeedbackCompleteDialog({
  ticketGranted,
  ticketBalance,
  onLeave,
}: {
  ticketGranted: boolean;
  ticketBalance?: number;
  onLeave: () => void;
}) {
  return (
    <Dialog className={styles.dialog} isOpen onCancel={onLeave}>
      {ticketGranted ? (
        <>
          <Dialog.Header>
            피드백을 작성하여
            <br />
            면접권 <span className={feedbackStyles.highlight}>1장</span>을
            지급합니다
          </Dialog.Header>
          <Dialog.Body className={feedbackStyles.rewardContent}>
            <div className={feedbackStyles.rewardGraphic}>
              <IconTicketBlack width={126} height={93} aria-hidden />
            </div>
            <dl className={feedbackStyles.rewardInfo}>
              <div className={feedbackStyles.rewardRow}>
                <dt>받은 면접권</dt>
                <dd className={feedbackStyles.rewardGained}>+1장</dd>
              </div>
              {ticketBalance !== undefined && (
                <div className={feedbackStyles.rewardRow}>
                  <dt>지금 면접권</dt>
                  <dd className={feedbackStyles.rewardValue}>
                    {ticketBalance}장
                  </dd>
                </div>
              )}
            </dl>
          </Dialog.Body>
        </>
      ) : (
        <>
          <Dialog.Header>피드백을 모두 제출했어요</Dialog.Header>
          <Dialog.Description>
            면접 결과가 공개되면 면접자가 피드백을 확인할 수 있어요.
          </Dialog.Description>
        </>
      )}
      <Dialog.Footer>
        <Button variant='dark' size='large' display='block' onClick={onLeave}>
          로비로 돌아가기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
