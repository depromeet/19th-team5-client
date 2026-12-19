import { useEffect, useRef } from 'react';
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
      '김대리에게 다가가 Space를 눌러주세요. 예상 질문을 받으면 30초 동안 답해주세요.',
    step: 3,
  },
  seat: {
    label: '앉기',
    title: '먼저 자리에 앉아주세요',
    description:
      '방향키로 의자에 다가가 Space를 눌러주세요. 1분이 지나면 자동으로 앉아요.',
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
  useKeyboardShortcut(shortcuts.interact, onInteract, nearby);
  const prompt = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (nearby) prompt.current?.focus({ preventScroll: true });
  }, [nearby]);
  const { label, ...guide } = prompts[kind];

  return (
    <ScreenAnchored
      anchor={anchor}
      fallbackClassName={styles.prompt}
      inset={inset}
    >
      <CoachMark open interviewRole='interviewee' {...guide}>
        <InteractionPrompt
          ref={prompt}
          label={label}
          shortcut={shortcuts.interact}
          disabled={!nearby}
          onClick={onInteract}
        />
      </CoachMark>
    </ScreenAnchored>
  );
}
