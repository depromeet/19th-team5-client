import { useEffect, useRef } from 'react';
import { Button } from '@/components/common/Button';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { ScreenAnchored } from '@/components/space/ScreenAnchored';
import { shortcuts } from '@/constants/space/shortcuts';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import type { ScreenAnchor } from '@/utils/space/screenAnchor';
import { action } from './ActionPulse.css';
import { CoachMark } from './CoachMark';
import * as styles from './PracticePrompt.css';

const inset = { top: 112, right: 24, bottom: 220, left: 24 };

export function PracticePrompt({
  kind,
  anchor,
  nearby,
  paused,
  onInteract,
}: {
  kind: 'npc' | 'seat';
  anchor: ScreenAnchor;
  nearby: boolean;
  paused: boolean;
  onInteract: () => void;
}) {
  const touch = navigator.maxTouchPoints > 0;
  const npc = kind === 'npc';
  const ready = nearby || touch;
  const label = npc ? '김대리에게 말 걸기' : '앉기';
  const hint = npc
    ? '김대리와 예상 질문을 연습해주세요'
    : '먼저 자리에 앉아주세요';
  const instruction = ready
    ? touch
      ? '버튼을 눌러주세요.'
      : 'Space를 누르거나 버튼을 클릭해주세요.'
    : `방향키로 ${npc ? '김대리에게' : '의자에'} 다가가세요.`;
  useKeyboardShortcut(shortcuts.interact, onInteract, ready && !paused);
  const prompt = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (nearby && !paused) prompt.current?.focus({ preventScroll: true });
  }, [nearby, paused]);

  const actionButton = (
    <CoachMark
      open={!paused}
      interviewRole='interviewee'
      placement='below'
      step={npc ? 3 : 1}
      title={hint}
      description={`${instruction} ${npc ? '마이크 없이 30초간 연습해요.' : '1분 뒤 자동으로 앉아요.'}`}
    >
      {touch ? (
        <Button
          variant='dark'
          size='large'
          className={paused ? undefined : action}
          onClick={onInteract}
        >
          {npc ? label : '바로 앉기'}
        </Button>
      ) : (
        <InteractionPrompt
          ref={prompt}
          label={label}
          shortcut={shortcuts.interact}
          disabled={!nearby}
          className={nearby && !paused ? action : undefined}
          onClick={onInteract}
        />
      )}
    </CoachMark>
  );
  if (touch) return <div className={styles.prompt}>{actionButton}</div>;
  return (
    <ScreenAnchored
      anchor={anchor}
      fallbackClassName={styles.prompt}
      inset={inset}
    >
      {actionButton}
    </ScreenAnchored>
  );
}
