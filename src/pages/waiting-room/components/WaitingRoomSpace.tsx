import {
  type ReactNode,
  type Ref,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { useBeforeUnload, useBlocker } from 'react-router';
import { GNB } from '@/components/common/GNB';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import {
  ScreenAnchored,
  type ScreenInset,
} from '@/components/space/ScreenAnchored';
import { SpaceShell } from '@/components/space/SpaceShell';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { shortcuts } from '@/constants/space/shortcuts';
import { useKeyboardShortcut } from '@/hooks/space/useKeyboardShortcut';
import type {
  AvatarPosition,
  Movement,
} from '@/hooks/waiting-room/roomSnapshot';
import { visuallyHidden } from '@/styles/a11y.css';
import type { InterviewRole } from '@/types/interview/interview';
import type { Participant } from '@/types/waiting-room/participant';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import * as styles from '../WaitingRoomPage.css';
import { InterviewerWaitingRoomScene } from './InterviewerWaitingRoomScene';
import { ParticipantsPanel } from './ParticipantsPanel';
import { RoomStatus } from './RoomStatus';
import {
  type WaitingRoomInteractable,
  WaitingRoomScene,
} from './WaitingRoomScene';

/**
 * 말 걸기 안내가 김대리를 따라 움직일 때 비워 둘 화면 가장자리(px).
 * 위는 방 상태 표시(top 24px · 높이 약 60px), 아래는 마이크 독(bottom 32px · 높이 약 72px)을 피한다.
 */
const npcPromptInset: ScreenInset = {
  top: 96,
  right: 24,
  bottom: 120,
  left: 24,
};

// 좁은 화면에서는 참가자 카드 아래의 고정 위치를 사용해 3D 앵커가 HUD를 덮지 않게 한다.
const compactRoomQuery = '(max-width: 600px)';

function subscribeCompactRoom(onChange: () => void) {
  const query = window.matchMedia(compactRoomQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isCompactRoom() {
  return window.matchMedia(compactRoomQuery).matches;
}

export function WaitingRoomSpace({
  interviewRole: role,
  participants,
  roster = participants,
  capacity,
  title,
  remainingSeconds,
  isRoomFocused,
  openNpc,
  positions,
  onMove,
  countdown,
  headerRef,
  children,
}: {
  interviewRole: InterviewRole;
  participants: readonly Participant[];
  /** 참가자 패널 목록. 3D 장면에는 같은 역할만 보이지만 패널에는 다른 역할도 보일 때 넘긴다. */
  roster?: readonly Participant[];
  capacity: number | undefined;
  title: string;
  remainingSeconds?: number;
  isRoomFocused: boolean;
  openNpc: () => void;
  positions?: Record<string, AvatarPosition>;
  onMove?: (move: Movement) => void;
  countdown?: ReactNode;
  headerRef?: Ref<HTMLElement>;
  children: ReactNode;
}) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) =>
      historyAction === 'POP' &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('대기실에서 나가시겠어요?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useBeforeUnload((event) => {
    event.preventDefault();
    event.returnValue = true;
  });

  const isInterviewer = role === 'interviewer';
  const [nearby, setNearby] = useState<WaitingRoomInteractable | null>(null);
  const [npcAnchor] = useState(createScreenAnchor);
  const canTalkToNpc = nearby === 'npc';
  const compactRoom = useSyncExternalStore(subscribeCompactRoom, isCompactRoom);
  const npcPrompt = (
    <InteractionPrompt
      shortcut={shortcuts.interact}
      label='김대리에게 말 걸기'
      disabled={!canTalkToNpc}
      onClick={openNpc}
    />
  );
  useKeyboardShortcut(
    shortcuts.interact,
    openNpc,
    isRoomFocused && !isInterviewer && canTalkToNpc,
  );
  return (
    <SpaceShell
      header={
        <GNB ref={headerRef} variant='waiting' labels={gnbLabels.waiting} />
      }
      scene={
        isInterviewer ? (
          <InterviewerWaitingRoomScene
            participants={participants}
            positions={positions}
            onMove={onMove}
            canMove={isRoomFocused}
          />
        ) : (
          <WaitingRoomScene
            participants={participants}
            positions={positions}
            onMove={onMove}
            canMove={isRoomFocused}
            onNearbyChange={setNearby}
            npcAnchor={npcAnchor}
          />
        )
      }
    >
      <h1 className={visuallyHidden}>
        {isInterviewer ? '면접관 대기실' : '면접 대기실'}
      </h1>
      {countdown ?? (
        <ParticipantsPanel
          className={styles.participants}
          participants={roster}
          capacity={capacity}
        />
      )}
      <RoomStatus
        className={styles.status}
        title={title}
        remainingSeconds={remainingSeconds}
      />
      {/* 넓은 화면은 김대리 머리 위, 좁은 화면은 참가자 목록 아래에 안내한다.
            가까이 가야 누를 수 있고 면접관 대기실에는 김대리가 없다. */}
      {isRoomFocused &&
        !isInterviewer &&
        (compactRoom ? (
          <div className={styles.npcPrompt}>{npcPrompt}</div>
        ) : (
          <ScreenAnchored
            anchor={npcAnchor}
            fallbackClassName={styles.npcPrompt}
            inset={npcPromptInset}
          >
            {npcPrompt}
          </ScreenAnchored>
        ))}
      {children}
    </SpaceShell>
  );
}
