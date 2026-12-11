import {
  IconCouponFill,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import * as styles from './InterviewerOnboarding.css';

const steps = [
  {
    title: '대기실에 입장했어요',
    description: '15분간 대기하면서 면접을 준비해요',
  },
  {
    title: '사전 작성된 질문지를 확인해요',
    description: '어떤 질문을 할지 미리 고민해보세요',
  },
  {
    title: '면접이 시작되면 질문을 골라요',
    description: '30분간 면접을 진행해요',
  },
  {
    title: '면접을 마치면 면접권을 1장 받아요',
    description: '받은 면접권으로 다음 면접을 예약할 수 있어요',
  },
] as const;

export function InterviewerOnboarding({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  return (
    <Dialog
      isOpen
      className={styles.dialog}
      closedby='closerequest'
      onCancel={onClose}
    >
      <IconButton
        size='large'
        className={styles.close}
        aria-label='대기실 안내 닫기'
        onClick={onClose}
      >
        <IconXmarkLine />
      </IconButton>
      <div className={styles.card}>
        <Dialog.Header className={styles.centered}>{step.title}</Dialog.Header>
        <Dialog.Description className={styles.centered}>
          {step.description}
        </Dialog.Description>
        <Dialog.Body>
          <div className={styles.visual} aria-hidden='true'>
            {index === 0 && (
              <>
                <span className={styles.badge}>대기실　|　면접까지 15:00</span>
                <div className={styles.avatars}>
                  {[0, 1, 2, 3].map((n) => (
                    <AvatarPortrait
                      key={n}
                      size='small'
                      className={styles.avatar}
                    />
                  ))}
                </div>
              </>
            )}
            {index === 1 && (
              <div className={styles.peek}>
                <span>▣　작성한 질문지</span>
                <strong>2부 질문 3개</strong>
                <p>대기실에서는 볼 수만 있어요</p>
                <ol>
                  <li>예약 완료율 18%는 어떻게 확인했나요?</li>
                  <li>A/B 테스트 결과가 예상과 달랐다면?</li>
                  <li>팀원과 의견이 갈렸을 때 어떻게 했나요?</li>
                </ol>
                <b>닫기</b>
              </div>
            )}
            {index === 2 && (
              <div className={styles.questions}>
                <div className={styles.chips}>
                  <span>공통 질문</span>
                  <span>커스텀 질문</span>
                </div>
                <p>간단하게 자기소개 부탁드려요</p>
                <p>다른 사람에게 도움을 받아 성과를 낸 경험이 있나요?</p>
                <b>질문하기</b>
              </div>
            )}
            {index === 3 && (
              <div className={styles.reward}>
                <span className={styles.ticket}>
                  <IconCouponFill size={80} />
                </span>
                <span className={styles.rewardBadge}>+1장</span>
              </div>
            )}
          </div>
          <div className={styles.dots} aria-hidden='true'>
            {steps.map((item, n) => (
              <span key={item.title} data-current={n === index} />
            ))}
          </div>
        </Dialog.Body>
        <Dialog.Footer>
          {index > 0 && (
            <Button
              variant='secondary'
              size='large'
              display='block'
              onClick={() => setIndex((n) => n - 1)}
            >
              이전
            </Button>
          )}
          <Button
            variant='dark'
            size='large'
            display='block'
            onClick={() =>
              index === steps.length - 1 ? onClose() : setIndex((n) => n + 1)
            }
          >
            {index === steps.length - 1 ? '대기실 둘러보기' : '다음'}
          </Button>
        </Dialog.Footer>
      </div>
    </Dialog>
  );
}
