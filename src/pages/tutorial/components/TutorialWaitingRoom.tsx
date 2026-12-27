import { useEffect, useState } from 'react';
import { IconIdCard } from '@/assets/icons';
import { Avatar } from '@/components/common/Avatar';
import { Button } from '@/components/common/Button';
import { Tag } from '@/components/common/Tag';
import { Timer } from '@/components/common/Timer';
import { largeTag } from '@/components/interview/LargeTag.css';
import { WrittenQuestionsOverlay } from '@/components/question-sheet/WrittenQuestionsOverlay';
import { InteractionPrompt } from '@/components/space/InteractionPrompt';
import { SpaceShell } from '@/components/space/SpaceShell';
import { roleLabels } from '@/constants/interview/roleLabels';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import { shortcuts } from '@/constants/space/shortcuts';
import { useNow } from '@/hooks/common/useNow';
import { customQuestions } from '@/mocks/interview-room/questions';
import { npcQuestions } from '@/mocks/waiting-room/npc';
import { DocumentPeek } from '@/pages/waiting-room/components/DocumentPeek';
import { InterviewerQuestionPeek } from '@/pages/waiting-room/components/InterviewerQuestionPeek';
import * as preview from '@/pages/waiting-room/components/InterviewerQuestionPeek.css';
import { InterviewerWaitingRoomScene } from '@/pages/waiting-room/components/InterviewerWaitingRoomScene';
import * as panel from '@/pages/waiting-room/components/LiveParticipantsPanel.css';
import { MicDock } from '@/pages/waiting-room/components/MicDock';
import { MyResumeOverlay } from '@/pages/waiting-room/components/MyResumeOverlay';
import { NpcPracticeSheet } from '@/pages/waiting-room/components/NpcPracticeSheet';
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
const questionOwners = tutorialCandidates.map((candidate) => ({
  ...candidate,
  label: `면접자 ${candidate.id}`,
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

// 김대리 연습 중에는 대기실 시간을, 종료 확인 중에는 연습 시간을 멈춘다.
function usePracticeCountdown(seconds: number, paused: boolean) {
  const now = useNow(!paused);
  const [end, setEnd] = useState(() => now + seconds * 1000);
  useEffect(() => {
    if (!paused) return;
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      setEnd((previous) => previous + duration);
    };
  }, [paused]);
  return Math.max(0, Math.ceil((end - now) / 1000));
}

function PracticeTimer({
  paused,
  onFinish,
}: {
  paused: boolean;
  onFinish: () => void;
}) {
  const remaining = usePracticeCountdown(30, paused);
  useEffect(() => {
    if (!paused && remaining === 0) onFinish();
  }, [remaining, paused, onFinish]);
  return (
    <Timer
      seconds={remaining}
      label='남은 연습 시간'
      className={styles.timer}
    />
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
              title='남은 시간을 확인해주세요'
              description='화면 위 타이머에서 면접 시작까지 남은 시간을 확인해주세요. 기다리는 동안 김대리와 답변을 연습할 수 있어요.'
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
                    ? '내 서류를 확인해주세요'
                    : '사전 질문을 확인해주세요'
                }
                description={
                  interviewee
                    ? '면접관이 보는 자기소개서와 경험을 여기서 다시 확인해주세요.'
                    : '면접자마다 질문을 3개까지 써둘 수 있어요. 튜토리얼에선 미리 써뒀으니 확인해주세요.'
                }
              >
                <div>
                  {interviewee ? (
                    <DocumentPeek
                      key={resumeKey}
                      defaultExpanded={expanded}
                      tone='interviewee'
                      label='내 자소서'
                      icon={
                        <IconIdCard width={48} height={48} aria-hidden='true' />
                      }
                      headerIcon={
                        <IconIdCard width={24} height={24} aria-hidden='true' />
                      }
                      title='내가 제출한 서류 2개'
                      description='면접관도 같은 서류를 보고 질문해요'
                      detailLabel='상세보기'
                      preview={
                        <div className={preview.counts}>
                          <div className={preview.row}>
                            자기소개서
                            <strong>{practiceResume.resume.length}문항</strong>
                          </div>
                          <div className={preview.row}>
                            이력 · 포트폴리오
                            <strong>
                              PDF {practiceResume.portfolios?.length ?? 0}개
                            </strong>
                          </div>
                        </div>
                      }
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
            renderTimer: (paused) => (
              <PracticeTimer paused={paused} onFinish={onEnter} />
            ),
            endDescription: '김대리와 연습을 마치면 면접장으로 이동해요.',
            onFinish: onEnter,
          }}
          onClose={() => setStep('npc')}
        />
      )}
    </>
  );
}
