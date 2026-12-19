import * as pageStyles from '../HomePage.css';
import { useMotionTrigger } from '../useMotionTrigger';
import { LandingTabs } from './LandingTabs';
import * as styles from './PeerInterviews.css';
import { RolePairIllustration } from './RolePairIllustration';

const roles = [
  {
    label: '면접관',
    benefits: [
      {
        title: '질문하고, 듣고, 피드백을 남겨요',
        description:
          '준비한 질문으로 면접을 진행하고,\n답변을 들으며 키워드와 한 줄 평을 남겨요',
      },
      {
        title: '다른 사람 답변에서 내 답변이 보여요',
        description:
          '좋은 답변과 아쉬운 답변을 직접 들으며\n내 답변의 빈틈을 찾아요',
      },
      {
        title: '평가하면서 나만의 기준이 생겨요',
        description:
          '키워드를 직접 체크해 보며 좋은 답변의 기준을\n내 답변에도 적용해요',
      },
    ],
  },
  {
    label: '면접자',
    benefits: [
      {
        title: '30분간 면접을 진행해요',
        description:
          '면접 공통 질문부터 면접관이 준비한 질문까지\n30분간 주어진 질문에 직접 답변해요',
      },
      {
        title: '낯선 사람 앞에서 말하는 법을 길러요',
        description:
          'AI로는 느낄 수 없는 실전 긴장감 속에서\n낯선 사람 앞에 익숙해져요',
      },
      {
        title: '녹음과 피드백으로 복기해요',
        description:
          '내 답변을 다시 듣고, 면접관이 체크한\n좋았던 점과 아쉬운 점을 확인해요',
      },
    ],
  },
];

export function PeerInterviews() {
  const sectionRef = useMotionTrigger<HTMLElement>();

  return (
    <section ref={sectionRef}>
      <div className={styles.intro}>
        <div>
          <h2 className={pageStyles.title}>오늘은 면접자, 내일은 면접관</h2>
          <p className={pageStyles.description}>
            면접관으로 참여하면 면접권 1장.
            <br />그 면접권으로 면접자 자리를 예약해요.
          </p>
        </div>
        <RolePairIllustration label='면접자 차분한 수달의 방문증과 면접관 단단한 곰의 사원증' />
      </div>
      <div className={styles.roles}>
        <div className={pageStyles.container}>
          <LandingTabs
            label='면접 역할'
            items={roles.map(({ label, benefits }) => ({
              label,
              content: (
                <ol className={styles.benefits}>
                  {benefits.map(({ title, description }, index) => (
                    <li key={title} className={styles.benefit}>
                      <span className={styles.number}>0{index + 1}</span>
                      <h3 className={styles.title}>{title}</h3>
                      <p className={styles.description}>{description}</p>
                    </li>
                  ))}
                </ol>
              ),
            }))}
          />
        </div>
      </div>
    </section>
  );
}
