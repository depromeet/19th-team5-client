import * as pageStyles from '../HomePage.css';
import * as styles from './InterviewSteps.css';

const steps = [
  {
    image: 'booking',
    alt: '오전 10시 인성면접 A룸 예약 상세보기 예시',
    title: '시간 맞춰 예약',
    description: '매일 오전 8시, 오늘의 면접방이 열려요',
  },
  {
    image: 'waitingRoom',
    alt: '아바타 네 명이 모두 준비를 마친 대기실 예시',
    title: '아바타로 입장',
    description: '30분간 실제 사람들과 면접 연습해요',
  },
  {
    image: 'debrief',
    alt: '공통 질문과 받은 키워드, 내 답변이 함께 있는 복기 화면 예시',
    title: '가볍게 돌아보기',
    description: (
      <>
        질문
        <span className={pageStyles.divider} />내 답변
        <span className={pageStyles.divider} />
        키워드가 남아요
      </>
    ),
  },
];

export function InterviewSteps() {
  return (
    <section className={styles.steps}>
      <h2 className={pageStyles.title}>
        <span className={pageStyles.accent}>30분</span>만 투자하고 면접 준비 끝!
      </h2>
      <ol className={styles.stepGrid}>
        {steps.map((step, index) => (
          <li key={step.image}>
            <img
              className={styles.stepImage}
              src={`/images/landing/${step.image}.webp`}
              alt={step.alt}
              width={795}
              height={640}
              loading='lazy'
            />
            <p className={styles.stepLabel}>STEP 0{index + 1}</p>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.stepDescription}>{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
