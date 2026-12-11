import { IconXmarkLine } from '@karrotmarket/react-monochrome-icon';
import {
  IconReviewDelivery,
  IconReviewExample,
  IconReviewImprovement,
} from '@/assets/icons';
import GuideAvatar from '@/assets/waiting-room/guideAvatar.svg?react';
import ParticipantAvatar from '@/assets/waiting-room/participantAvatar.svg?react';
import QuestionDocument from '@/assets/waiting-room/questionDocument.svg?react';
import ticketReward from '@/assets/waiting-room/ticketReward.svg';
import { Tag } from '@/components/common/Tag';
import { Timer } from '@/components/common/Timer';
import { Keycap } from '@/components/space/Keycap';
import { shortcuts } from '@/constants/space/shortcuts';
import * as styles from './OnboardingPreview.css';

export function ArrivalPreview({ ready = false }: { ready?: boolean }) {
  return (
    <>
      <Timer
        tone='dark'
        className={styles.arrivalTimer}
        label={
          <>
            <span className={styles.roomLabel}>대기실</span>
            {ready ? '시작까지' : '면접까지'}
          </>
        }
        seconds={ready ? 14 * 60 + 59 : 15 * 60}
      />
      <div className={styles.faces}>
        <ParticipantAvatar className={styles.face} />
        <GuideAvatar className={styles.face} />
        <ParticipantAvatar className={styles.face} />
        <ParticipantAvatar className={styles.face} />
      </div>
      {ready && <span className={styles.ready}>4/4 준비 완료</span>}
    </>
  );
}

export function SheetPreview() {
  return (
    <div className={styles.sheet}>
      <div className={styles.sheetHeader}>
        <QuestionDocument />
        작성한 질문지
        <IconXmarkLine size={14} className={styles.sheetClose} />
      </div>
      <strong className={styles.title}>작성한 질문 3개</strong>
      <span className={styles.note}>대기실에서는 읽기만 할 수 있어요</span>
      <ol className={styles.list}>
        <li>예약 완료율 18%는 어떻게 확인했나요?</li>
        <li>A/B 테스트 결과가 예상과 달랐다면?</li>
        <li>팀원과 의견이 갈렸을 때 어떻게 조율했나요?</li>
      </ol>
      <span className={styles.action}>닫기</span>
    </div>
  );
}

export function QuestionPreview() {
  return (
    <div className={styles.panel}>
      <div className={styles.row}>
        <Tag tone='good'>공통 질문</Tag>
        <Tag tone='gray'>커스텀 질문</Tag>
      </div>
      <span className={styles.selectedQuestion}>
        간단하게 자기소개 부탁드려요
      </span>
      <span className={styles.question}>
        다른 사람에게 도움을 받아 성과를 낸 경험이 있나요?
      </span>
      <span className={styles.action}>질문하기</span>
    </div>
  );
}

export function RewardPreview() {
  return (
    <div className={styles.reward}>
      <img
        src={ticketReward}
        alt=''
        width={140}
        height={140}
        className={styles.pass}
      />
      <span className={styles.count}>+1장</span>
    </div>
  );
}

function SpaceHint({ label }: { label: string }) {
  return (
    <span className={styles.hint}>
      <Keycap>{shortcuts.interact.label}</Keycap>
      {label}
    </span>
  );
}

export function PracticePreview() {
  return (
    <>
      <SpaceHint label='면접 도우미에게 말 걸기' />
      <div className={styles.panel}>
        <div className={styles.row}>
          <GuideAvatar className={styles.helper} />
          <div>
            <strong>면접 도우미</strong>
            <div className={styles.note}>예상 질문 3 / 8</div>
          </div>
        </div>
        <strong className={styles.title}>1분 자기소개, 시작해볼까요?</strong>
        <span className={styles.practiceAction}>연습하기</span>
      </div>
    </>
  );
}

export function SeatPreview() {
  return (
    <>
      <div className={styles.panel}>
        <div className={styles.spread}>
          <span className={styles.note}>Q1 · 공통 질문</span>
          <Timer tone='dark' label='면접 중' seconds={28 * 60 + 40} />
        </div>
        <strong className={styles.title}>간단하게 자기소개 부탁드려요</strong>
        <Timer className={styles.recording} label='답변 녹음 중' seconds={42} />
      </div>
      <SpaceHint label='자리에 앉기' />
    </>
  );
}

const keywords = [
  { label: '구체적인 사례', Icon: IconReviewExample, positive: true, count: 2 },
  { label: '명확한 전달', Icon: IconReviewDelivery, positive: true, count: 2 },
  {
    label: '근거가 부족해요',
    Icon: IconReviewImprovement,
    positive: false,
    count: 1,
  },
];

export function ResultPreview() {
  return (
    <div className={styles.panel}>
      <strong className={styles.title}>
        11.18 (수) 면접 결과가 도착했어요
      </strong>
      <span className={styles.note}>
        받은 피드백 · 면접관 2명이 남긴 키워드예요
      </span>
      <div className={styles.keywords}>
        {keywords.map(({ label, Icon, positive, count }) => (
          <div className={styles.keyword} key={label}>
            <Tag tone={positive ? 'good' : 'bad'}>
              {positive ? '좋았던 점' : '아쉬운 점'}
            </Tag>
            <Icon width={32} height={32} />
            <strong>{label}</strong>
            <span className={styles.note}>면접관 {count}명이 체크했어요</span>
          </div>
        ))}
      </div>
    </div>
  );
}
