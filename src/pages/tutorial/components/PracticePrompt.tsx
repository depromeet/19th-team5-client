import { useEffect, useRef } from 'react';
import { Button } from '@/components/common/Button';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { ScreenAnchored } from '@/components/space/ScreenAnchored';
import { shortcuts } from '@/constants/space/shortcuts';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import type { ScreenAnchor } from '@/utils/space/screenAnchor';
import { CoachMark } from './CoachMark';
import * as styles from './PracticePrompt.css';

const inset = { top: 112, right: 24, bottom: 264, left: 24 };
// 카메라가 움직여도 대화 버튼이 타이머를 가리지 않도록 위쪽 공간을 남긴다.
const npcInset = {
  ...inset,
  get top() {
    return window.innerHeight <= 420 ? inset.top : 192;
  },
};

export function PracticePrompt({
  kind,
  anchor,
  nearby = false,
  onInteract,
}: {
  kind: 'npc' | 'seat';
  anchor: ScreenAnchor;
  nearby?: boolean;
  /** 앉기: 자리에 앉는다. 김대리: 코치마크의 다음 버튼으로 면접장에 간다. */
  onInteract: () => void;
}) {
  const touch = navigator.maxTouchPoints > 0;
  const npc = kind === 'npc';
  const ready = !npc && (nearby || touch);
  const label = npc ? '김대리에게 말 걸기' : '앉기';
  const hint = npc
    ? '김대리에게 말을 걸어보세요'
    : '이동해서 자리에 앉아주세요';
  const key = touch ? '버튼을' : '스페이스 바를';
  const instruction = npc
    ? `김대리에게 다가가 ${key} 눌러주세요.\n예상 질문을 받으며 긴장을 풀어요.`
    : `1분동안 자리에 앉지 않으면 자동으로 앉아요.\n의자 가까이에서 ${key} 눌러주세요.`;
  useKeyboardShortcut(shortcuts.interact, onInteract, ready);
  const prompt = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (nearby) prompt.current?.focus({ preventScroll: true });
  }, [nearby]);

  const actionButton = (
    <CoachMark
      open
      interviewRole='interviewee'
      placement={npc ? 'npc' : 'seat'}
      step={npc ? 3 : 1}
      title={hint}
      description={instruction}
      onNext={npc ? onInteract : undefined}
    >
      {npc ? (
        // 튜토리얼에서는 김대리와 대화하지 않는다. 말 걸기 위치만 보여 준다.
        <div className={styles.actions} inert>
          <InteractionPrompt label={label} shortcut={shortcuts.interact} />
        </div>
      ) : touch ? (
        <Button variant='dark' size='large' onClick={onInteract}>
          바로 앉기
        </Button>
      ) : (
        <div className={styles.actions}>
          <InteractionPrompt
            className={styles.otherSeat}
            aria-label='위쪽 의자에 앉기'
            label={label}
            shortcut={shortcuts.interact}
            disabled={!nearby}
            onClick={onInteract}
          />
          <InteractionPrompt
            ref={prompt}
            label={label}
            shortcut={shortcuts.interact}
            disabled={!nearby}
            onClick={onInteract}
          />
        </div>
      )}
    </CoachMark>
  );
  if (touch) return <div className={styles.prompt}>{actionButton}</div>;
  return (
    <ScreenAnchored
      anchor={anchor}
      fallbackClassName={npc ? styles.prompt : styles.seat}
      inset={npc ? npcInset : inset}
    >
      {actionButton}
    </ScreenAnchored>
  );
}
