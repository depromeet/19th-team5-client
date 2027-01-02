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
        title: '다른 사람 답변에서 면접 스킬이 보여요',
        description:
          '내 기준 좋은 답변과 아쉬운 답변을 직접 들으며\n나라면 어떻게 대답할까 사고하는 능력을 길러요.',
      },
      {
        title: '평가하면서 면접을 이해해요',
        description:
          '키워드를 직접 체크해 보며 좋은 답변의 기준을\n생각하고 면접의 평가 과정을 이해해봐요.',
      },
    ],
  },
  {
    label: '면접자',
    benefits: [
      {
        title: '30분간 면접을 진행해요',
        description:
          '면접 공통 질문부터 면접관이 준비한 질문까지\n30분간 주어진 질문에 직접 대답해요.',
      },
      {
        title: '사람 앞에서 말하는 법을 길러요',
        description:
          'AI로는 느낄 수 없는 실제 사람 앞의 긴장감 속에서\n주어진 질문에 떨지않고 대답하는 것에 익숙해져요.',
      },
      {
        title: '녹음과 피드백으로 복기해요',
        description:
          '내 답변을 다시 듣고, 면접관이 체크한\n좋았던 점과 아쉬운 점을 확인하며 면접을 이해해요.',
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
            면접관으로 참여하면 면접권 1장을 지급해요!
            <br />
            면접권으로 면접자 역할로 면접을 연습할 수 있어요!
          </p>
        </div>
        <RolePairIllustration />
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
