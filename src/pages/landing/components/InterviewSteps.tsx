import * as pageStyles from '../HomePage.css';
import { useMotionTrigger } from '../useMotionTrigger';
import { BookingIllustration } from './BookingIllustration';
import { DebriefIllustration } from './DebriefIllustration';
import * as styles from './InterviewSteps.css';
import { WaitingRoomIllustration } from './WaitingRoomIllustration';

const steps = [
  {
    Illustration: BookingIllustration,
    alt: '오전 10시 인성면접 A룸 예약 상세보기 예시',
    title: '원하는 시간에 예약',
    description: '매일 자정, 오늘의 면접방 9개가 새로 열려요.',
  },
  {
    Illustration: WaitingRoomIllustration,
    alt: '아바타 네 명이 모두 준비를 마친 대기실 예시',
    title: '아바타로 면접장 입잔',
    description: '최대 30분간 실제 사람들과 면접을 연습해요.',
  },
  {
    Illustration: DebriefIllustration,
    alt: '공통 질문과 받은 키워드, 내 답변이 함께 있는 복기 화면 예시',
    title: '나의 면접스킬 돌아보기',
    description: (
      <>
        질문
        <span className={pageStyles.divider} />내 답변
        <span className={pageStyles.divider} />
        면접 키워드를 통해 회고해요.
      </>
    ),
  },
];

export function InterviewSteps() {
  const sectionRef = useMotionTrigger<HTMLElement>();

  return (
    <section ref={sectionRef} className={styles.steps}>
      <h2 className={pageStyles.title}>
        <span className={styles.duration}>30분</span>만 투자하고 면접 준비 끝!
      </h2>
      <ol className={styles.stepGrid}>
        {steps.map(({ Illustration, ...step }, index) => (
          <li key={step.title}>
            <Illustration label={step.alt} />
            <p className={styles.stepLabel}>STEP 0{index + 1}</p>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.stepDescription}>{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
