import * as pageStyles from '../HomePage.css';
import { useMotionTrigger } from '../useMotionTrigger';
import * as styles from './ServiceOverview.css';

const surveyResults = [
  {
    topic: '면접을 준비할 때',
    question: '가장 막막한 건 무엇인가요?',
    answer: '말로 전달하기',
    value: 33.3,
  },
  {
    topic: '모의면접을 하지 못하는',
    question: '가장 큰 이유는 무엇인가요?',
    answer: '낯선 사람 앞이 부담돼요',
    value: 42,
  },
  {
    topic: 'AI로 면접을 연습해 봤을 때',
    question: '가장 아쉬운 점은 무엇인가요?',
    answer: '긴장감이 없어요',
    value: 52.6,
  },
];

export function ServiceOverview() {
  const sectionRef = useMotionTrigger<HTMLElement>();

  return (
    <section id='service' ref={sectionRef} className={styles.survey}>
      <div className={pageStyles.container}>
        <h2 className={pageStyles.title}>면접 준비, 막막한 게 당연해요</h2>
        <p className={styles.surveySource}>
          5팀 유저 리서치
          <span className={pageStyles.divider} />
          설문 105명
          <span className={pageStyles.divider} />
          11/17-11/20
        </p>
        <ul className={styles.surveyGrid}>
          {surveyResults.map(({ topic, question, answer, value }, index) => (
            <li
              className={`${styles.surveyCard} ${styles.surveyCardMotion[index]}`}
              key={topic}
            >
              <p className={styles.surveyQuestion}>
                {topic}
                <br />
                {question}
              </p>
              <p>{answer}</p>
              <strong className={styles.surveyValue}>
                <span className={pageStyles.accent}>{value}</span>
                <span className={styles.percent}>%</span>
              </strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
