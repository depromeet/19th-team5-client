import { IconClockFill } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { FloatingButton } from '@/components/common/FloatingButton';
import { Tag } from '@/components/common/Tag';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { roleLabels } from '@/constants/interview/roleLabels';
import { shortcuts } from '@/constants/space/shortcuts';
import { WorldChatBar } from '@/pages/lobby/components/WorldChatBar';
import { worldChat } from '@/pages/lobby/LobbyPage.css';
import type { InterviewRole } from '@/types/interview/interview';
import { portraits } from '../tutorialData';
import * as styles from './TutorialHub.css';
import { TutorialSkipDialog } from './TutorialSkipDialog';

const flows = [
  { role: 'interviewee', detail: '대기실 → 질문 받고 마이크로 답하기' },
  {
    role: 'interviewer',
    detail: '대기실 → 질문 카드 골라 질문하기 → 조기 종료',
  },
] as const;

const messages = {
  interviewee: [
    '튜토리얼을 시작할게요',
    '면접자와 면접관을 한 번씩 체험해보세요. 면접권은 사용되지 않아요.\n상대는 연습용 봇이에요!',
  ],
  interviewer: [
    '다음은 면접관이에요',
    '면접자 플로우를 마쳤어요. 이번엔 질문하는 역할이 되어봐요.',
  ],
  complete: [
    '튜토리얼을 모두 마쳤어요!',
    '튜토리얼은 로비 면접 연습방에서 다시 할 수 있어요.',
  ],
};

export function TutorialHub({
  role,
  onStart,
  onComplete,
  fromPracticeRoom,
  onExit,
}: {
  role: InterviewRole | null;
  onStart: () => void;
  onComplete: () => void;
  fromPracticeRoom: boolean;
  onExit: () => void;
}) {
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [title, description] = messages[role ?? 'complete'];
  return (
    <>
      {!fromPracticeRoom && (
        <div className={styles.backdrop} inert data-skip={confirmSkip}>
          <InteractionPrompt
            className={styles.kiosk}
            shortcut={shortcuts.interact}
            label='예약 키오스크 사용하기'
          />
          <WorldChatBar
            className={worldChat}
            tutorialPreview={role === 'interviewee' ? 'closed' : 'panel'}
          />
          <FloatingButton
            className={styles.clock}
            tone='primary'
            icon={<IconClockFill size={44} aria-hidden='true' />}
            aria-label='예약된 면접 펼치기'
          />
        </div>
      )}
      {confirmSkip ? (
        <TutorialSkipDialog
          isOpen
          onContinue={() => setConfirmSkip(false)}
          onSkip={onExit}
        />
      ) : (
        <Dialog
          key={title}
          isOpen
          className={styles.dialog}
          closedby='closerequest'
          onCancel={() => (role ? setConfirmSkip(true) : onComplete())}
        >
          <Dialog.Header>{title}</Dialog.Header>
          <Dialog.Description className={styles.description}>
            {description}
          </Dialog.Description>
          <Dialog.Body className={styles.flows}>
            {flows.map((flow) => {
              const current = flow.role === role;
              const done =
                !role ||
                (role === 'interviewer' && flow.role === 'interviewee');
              return (
                <div
                  key={flow.role}
                  className={styles.flow}
                  aria-current={current ? 'step' : undefined}
                  data-dimmed={!!role && !current}
                >
                  <Avatar
                    className={styles.avatar}
                    imageUrl={portraits[flow.role]}
                  />
                  <div className={styles.detail}>
                    <strong className={styles.title} data-done={done}>
                      {roleLabels[flow.role]} 플로우
                    </strong>
                    {flow.detail}
                  </div>
                  <Tag
                    tone={done ? 'good' : 'white'}
                    className={current ? styles.current : undefined}
                  >
                    {done ? '완료' : '미완료'}
                  </Tag>
                </div>
              );
            })}
          </Dialog.Body>
          <Dialog.Footer>
            {role && (
              <Button
                display='block'
                size='large'
                variant='secondary'
                onClick={() => setConfirmSkip(true)}
              >
                건너뛰기
              </Button>
            )}
            <Button
              display='block'
              size='large'
              variant='dark'
              ref={(button) => button?.setAttribute('autofocus', '')}
              onClick={role ? onStart : onComplete}
            >
              {role ? `${roleLabels[role]} 시작하기` : '로비로 이동하기'}
            </Button>
          </Dialog.Footer>
        </Dialog>
      )}
    </>
  );
}
