import { useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Tag } from '@/components/common/Tag';
import { largeTag } from '@/components/interview/LargeTag.css';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { SpaceShell } from '@/components/space/SpaceShell';
import { roleLabels } from '@/constants/interview/roleLabels';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import { shortcuts } from '@/constants/space/shortcuts';
import { usePracticeCountdown } from '@/hooks/waiting-room/usePracticeCountdown';
import { customQuestions } from '@/mocks/interview-room/questions';
import { npcQuestions } from '@/mocks/waiting-room/npc';
import { InterviewerQuestionPeek } from '@/pages/waiting-room/components/InterviewerQuestionPeek';
import { InterviewerWaitingRoomScene } from '@/pages/waiting-room/components/InterviewerWaitingRoomScene';
import * as panel from '@/pages/waiting-room/components/LiveParticipantsPanel.css';
import { MicDock } from '@/pages/waiting-room/components/MicDock';
import { MyResumeOverlay } from '@/pages/waiting-room/components/MyResumeOverlay';
import { NpcPracticeSheet } from '@/pages/waiting-room/components/NpcPracticeSheet';
import { ResumePeek } from '@/pages/waiting-room/components/ResumePeek';
import { RoomStatus } from '@/pages/waiting-room/components/RoomStatus';
import {
  type WaitingRoomInteractable,
  WaitingRoomScene,
} from '@/pages/waiting-room/components/WaitingRoomScene';
import type { InterviewRole } from '@/types/interview/interview';
import type { Participant } from '@/types/waiting-room/participant';
import { createScreenAnchor } from '@/utils/space/screenAnchor';
import {
  practiceNpc,
  practiceResume,
  tutorialCandidates,
  tutorialParticipants,
} from '../tutorialData';
import { CoachMark } from './CoachMark';
import { PracticePrompt } from './PracticePrompt';
import { prompt } from './PracticePrompt.css';
import { TutorialBar } from './TutorialBar';
import * as styles from './TutorialWaitingRoom.css';

type Step = 'document' | 'detail' | 'npc' | 'practice';
// 대기실의 사전 질문 카드에는 시안의 예시 닉네임을 쓴다.
const ownerLabels = ['웃긴 수달', '깔끔한 코끼리'];
const questionOwners = tutorialCandidates.map((candidate, index) => ({
  ...candidate,
  label: ownerLabels[index] ?? candidate.label,
}));
const counts = Object.fromEntries(
  tutorialCandidates.map(({ id }) => [id, customQuestions[id].length]),
);
const practiceQuestions = npcQuestions.slice(1, 2);

function WaitingParticipants({ people }: { people: Participant[] }) {
  return (
    <section className={styles.participants} aria-label='참가자'>
      <div className={panel.header}>
        <h2 className={panel.title}>참가자</h2>
        <span className={panel.count}>
          {people.length} / {people.length}
        </span>
      </div>
      <ul className={panel.list}>
        {people.map(({ id, nickname, role, avatar, isMe, isReady }) => (
          <li key={id} className={panel.participant}>
            <Avatar
              className={panel.avatar}
              imageUrl={getCharacterPortrait(role, avatar)}
            />
            <span className={panel.text}>
              <span className={panel.name}>
                {nickname}
                {isMe && ' (나)'}
              </span>
              <span className={panel.role}>{roleLabels[role]}</span>
            </span>
            <Tag tone={isReady ? 'green' : 'gray'} className={largeTag}>
              {isReady ? '준비 완료' : '마이크 확인중'}
            </Tag>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TutorialWaitingRoom({
  role,
  onSkip,
  onEnter,
}: {
  role: InterviewRole;
  onSkip: () => void;
  onEnter: () => void;
}) {
  const interviewee = role === 'interviewee';
  const [step, setStep] = useState<Step>('document');
  const [expanded, setExpanded] = useState(!interviewee);
  const [resumeKey, setResumeKey] = useState(0);
  const [micOn, setMicOn] = useState(true);
  const [anchor] = useState(createScreenAnchor);
  const [nearby, setNearby] = useState<WaitingRoomInteractable | null>(null);
  const [participants] = useState(() => tutorialParticipants(role));
  const remaining = usePracticeCountdown(10 * 60, step === 'practice');
  const openDetail = () => setStep('detail');
  const closeDetail = () => (interviewee ? setStep('npc') : onEnter());
  function advanceGuide() {
    if (!interviewee) {
      onEnter();
      return;
    }
    // ‘다음’으로 서류를 열고 닫을 때만 DocumentPeek의 초기 펼침 상태를 다시 적용한다.
    setResumeKey((key) => key + 1);
    setExpanded(!expanded);
    if (expanded) setStep('npc');
  }
  return (
    <>
      {step !== 'detail' && (
        <TutorialBar role={role} current={0} onSkip={onSkip} />
      )}
      <SpaceShell
        header={null}
        scene={
          interviewee ? (
            <WaitingRoomScene
              participants={participants}
              canMove={step === 'npc'}
              onNearbyChange={setNearby}
              npcAnchor={anchor}
            />
          ) : (
            <InterviewerWaitingRoomScene
              participants={participants}
              canMove={false}
            />
          )
        }
      >
        <WaitingParticipants people={participants} />
        {step !== 'practice' && (
          <>
            <CoachMark
              open={step === 'document' && interviewee && !expanded}
              interviewRole={role}
              placement='timer'
              onNext={advanceGuide}
              step={1}
              title='면접 시작 전 대기실로 이동해요'
              description={
                '대기실은 예약 시각부터 10분 동안\n입장할 수 있고, 면접은 예약 20분 후에 시작돼요.\n예) 10시 예약: 10:00~10:10 입장, 10:20 시작'
              }
            >
              <RoomStatus
                className={
                  expanded
                    ? styles.statusWithDocument
                    : step === 'npc'
                      ? styles.statusWithPrompt
                      : styles.status
                }
                title='연습 대기실'
                remainingSeconds={remaining}
              />
            </CoachMark>
            <MicDock
              className={styles.mic}
              isMicOn={micOn}
              onToggleMic={() => setMicOn(!micOn)}
            />
            <div className={styles.document}>
              <CoachMark
                open={step === 'document' && (!interviewee || expanded)}
                interviewRole={role}
                placement='document'
                onNext={advanceGuide}
                step={interviewee ? 2 : 1}
                total={interviewee ? 3 : 1}
                title={
                  interviewee
                    ? '등록한 서류로 면접을 준비해요'
                    : '사전 질문을 작성해요'
                }
                description={
                  interviewee
                    ? '면접관이 보는 자기소개서와 경험을\n다시 확인하면서 면접을 준비해주세요.'
                    : '면접 전 면접자마다 질문을 대기실에서 작성해요.\n튜토리얼에서는 미리 써두었으니 위치만 확인해요.'
                }
              >
                <div>
                  {interviewee ? (
                    <ResumePeek
                      key={resumeKey}
                      resume={practiceResume}
                      variant='tutorial'
                      defaultExpanded={expanded}
                      onExpandedChange={(open) => {
                        setExpanded(open);
                        if (open) setStep('document');
                      }}
                      onOpenDetail={openDetail}
                    />
                  ) : (
                    <InterviewerQuestionPeek
                      defaultExpanded
                      candidates={questionOwners}
                      counts={counts}
                      onExpandedChange={setExpanded}
                      onOpen={openDetail}
                    />
                  )}
                </div>
              </CoachMark>
            </div>
          </>
        )}
        {step === 'npc' && (
          <PracticePrompt
            kind='npc'
            anchor={anchor}
            nearby={nearby === 'npc'}
            onInteract={() => setStep('practice')}
          />
        )}
        {!interviewee && (
          <div className={`${prompt} ${styles.previewPrompt}`} inert>
            <InteractionPrompt
              label='김대리에게 말 걸기'
              shortcut={shortcuts.interact}
            />
          </div>
        )}
      </SpaceShell>
      {step === 'detail' && (
        <div className={styles.detail}>
          {interviewee ? (
            <MyResumeOverlay
              isOpen
              isExample
              resume={practiceResume}
              remainingSeconds={remaining}
              onClose={closeDetail}
            />
          ) : (
            <WrittenQuestionsOverlay
              isOpen
              candidates={tutorialCandidates}
              questionsByCandidate={customQuestions}
              remainingSeconds={remaining}
              closeAction={
                <Button variant='dark' onClick={closeDetail}>
                  확인하고 면접장으로 이동
                </Button>
              }
              onClose={closeDetail}
            />
          )}
        </div>
      )}
      {step === 'practice' && (
        <NpcPracticeSheet
          isOpen
          npc={practiceNpc}
          questions={practiceQuestions}
          timedPractice={{
            timerClassName: styles.timer,
            endDescription: '김대리와 연습을 마치면 면접장으로 이동해요.',
            onFinish: onEnter,
          }}
          onClose={() => setStep('npc')}
        />
      )}
    </>
  );
}
