import { useEffect, useRef } from 'react';
import { Button } from '@/components/common/Button';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { ScreenAnchored } from '@/components/space/ScreenAnchored';
import { shortcuts } from '@/constants/space/shortcuts';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import type { ScreenAnchor } from '@/utils/space/screenAnchor';
import { CoachMark } from './CoachMark';
import * as styles from './PracticePrompt.css';

const prompts = {
  npc: {
    label: '김대리에게 말 걸기',
    title: '김대리와 예상 질문을 연습해주세요',
    description:
      '김대리에게 다가가 Space를 눌러주세요. 마이크 없이 30초 동안 소리 내어 연습해요.',
    touchDescription:
      '‘김대리에게 말 걸기’를 눌러주세요. 마이크 없이 30초 동안 소리 내어 연습해요.',
    step: 3,
  },
  seat: {
    label: '앉기',
    title: '먼저 자리에 앉아주세요',
    description:
      '방향키로 의자에 다가가 Space를 눌러주세요. 1분이 지나면 자동으로 앉아요.',
    touchDescription: '‘바로 앉기’를 눌러주세요. 1분이 지나면 자동으로 앉아요.',
    step: 1,
  },
} as const;

const inset = { top: 196, right: 24, bottom: 120, left: 24 };

export function PracticePrompt({
  kind,
  anchor,
  nearby,
  onInteract,
}: {
  kind: keyof typeof prompts;
  anchor: ScreenAnchor;
  nearby: boolean;
  onInteract: () => void;
}) {
  const touch = navigator.maxTouchPoints > 0;
  useKeyboardShortcut(shortcuts.interact, onInteract, nearby || touch);
  const prompt = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (nearby) prompt.current?.focus({ preventScroll: true });
  }, [nearby]);
  const { label, description, touchDescription, ...guide } = prompts[kind];
  const action = (
    <CoachMark
      open
      interviewRole='interviewee'
      description={touch ? touchDescription : description}
      {...guide}
    >
      {touch ? (
        <Button variant='dark' size='large' onClick={onInteract}>
          {kind === 'seat' ? '바로 앉기' : label}
        </Button>
      ) : (
        <InteractionPrompt
          ref={prompt}
          label={label}
          shortcut={shortcuts.interact}
          disabled={!nearby}
          onClick={onInteract}
        />
      )}
    </CoachMark>
  );
  // 터치 기기에는 캐릭터 이동 키가 없으므로 화면 안에 바로 누를 수 있는 버튼을 둔다.
  if (touch) return <div className={styles.prompt}>{action}</div>;
  return (
    <ScreenAnchored
      anchor={anchor}
      fallbackClassName={styles.prompt}
      inset={inset}
    >
      {action}
    </ScreenAnchored>
  );
}
