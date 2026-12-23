import { IconChevronRightLine } from '@karrotmarket/react-monochrome-icon';
import * as styles from './LandingFaq.css';
import { LandingTabs } from './LandingTabs';

const categories = [
  {
    label: '서비스 이용',
    questions: [
      {
        question: '왜 메타버스인가요? 그냥 화상으로 하면 안 되나요?',
        answer:
          '얼굴을 드러내는 부담 없이, 실제로 면접관과 마주 앉은 느낌을 만들기 위해서예요.\n시간에 맞춰 방이 열리고 질문 카드, 타이머, 기록이 자동으로 진행돼서 진행자를 따로 구할 필요도 없어요.',
      },
      {
        question: '가입하지 않아도 둘러볼 수 있나요?',
        answer:
          '네. 첫 화면에서 ‘로비 둘러보기’를 누르면 로비에 들어갈 수 있어요. 면접을 예약하려면 로그인해 주세요.',
      },
      {
        question: '익명인데 자소서와 이력은 어떻게 쓰나요?',
        answer:
          '아바타와 닉네임으로 참여해요. 이력서에는 이름이나 연락처 대신 면접에서 이야기하고 싶은 경험을 적어 주세요. 이력서 작성은 건너뛸 수 있어요.',
      },
      {
        question: '닉네임은 언제 정하나요?',
        answer:
          '회원가입 후 아바타를 고를 때 정해요. 직접 입력하거나 ‘랜덤으로 뽑기’로 추천받을 수 있어요.',
      },
      {
        question: '면접 결과는 어디서 확인하나요?',
        answer:
          '마이페이지의 ‘면접 기록’에서 참여한 면접을 선택하면 면접관이 남긴 키워드와 한 줄 평을 볼 수 있어요.',
      },
      {
        question: '지난 면접 기록을 다시 볼 수 있나요?',
        answer:
          '네. 마이페이지의 ‘면접 기록’에서 기간을 선택해 지난 면접을 찾아보세요.',
      },
    ],
  },
  {
    label: '면접 진행',
    questions: [
      {
        question: '면접은 어떻게 진행되나요?',
        answer:
          '대기실에서 마이크를 확인하고 면접방에 입장해요. 면접은 공통 질문, 커스텀 질문, 자유 질문 순서로 진행해요.',
      },
      {
        question: '면접관이 없으면 면접을 못 보나요?',
        answer:
          '면접관이 모이지 않아 면접이 취소되면 예약에 쓴 면접권 1장을 돌려드려요. 다른 시간대에 다시 예약할 수 있어요.',
      },
      {
        question: '면접 내용이 녹음되나요?',
        answer:
          '대기실에서 녹음 여부를 선택할 수 있어요. 녹음을 선택하면 내 답변만 녹음되고, 마이페이지에서 다시 듣거나 삭제할 수 있어요.',
      },
      {
        question: '면접관은 어떤 피드백을 남기나요?',
        answer:
          '답변에서 좋았던 점과 아쉬운 점을 키워드로 고르고 한 줄 평을 남겨요.',
      },
      {
        question: '마이크가 잘 안 되면 어떻게 하나요?',
        answer:
          '브라우저에서 마이크 사용을 허용해 주세요. 대기실의 마이크 테스트에서 입력 장치를 선택하고 녹음한 목소리를 다시 들어보세요.',
      },
    ],
  },
  {
    label: '예약과 면접권',
    questions: [
      {
        question: '면접방은 언제 열리나요?',
        answer:
          '매일 오전 8시에 새로운 면접방이 열려요. 로비의 예약 키오스크에서 시간대별로 남은 자리를 확인해 보세요.',
      },
      {
        question: '면접권은 어떻게 받나요?',
        answer:
          '가입하면 면접권 2장을 드려요. 면접관으로 참여해 평가를 제출하면 1장을 더 받아요. 면접자로 예약할 때는 1장을 사용해요.',
      },
      {
        question: '열린 면접방이 없으면 어떻게 하나요?',
        answer:
          '다른 날짜나 시간대를 선택하거나 ‘면접방 개설 요청하기’에서 원하는 시간에 방을 열어 달라고 요청해 보세요.',
      },
      {
        question: '예약을 바꾸거나 취소할 수 있나요?',
        answer:
          '면접 시작 1시간 전까지 예약을 취소하거나 역할을 바꿀 수 있어요. 마이페이지의 ‘면접 스케줄’에서 예약을 확인해 주세요.',
      },
      {
        question: '예약하고 못 가면 어떻게 되나요?',
        answer:
          '예약한 면접에 불참하면 노쇼 경고가 쌓여요. 경고가 2회 누적되면 이용이 제한돼요.',
      },
    ],
  },
];

export function LandingFaq() {
  return (
    <section className={styles.faq}>
      <h2 className={styles.faqTitle}>자주 묻는 질문</h2>
      <LandingTabs
        label='질문 분류'
        items={categories.map(({ label, questions }) => ({
          label,
          content: (
            <div className={styles.questions}>
              {questions.map(({ question, answer }) => (
                <details
                  className={styles.question}
                  key={question}
                  name='landing-faq'
                >
                  <summary className={styles.summary}>
                    {question}
                    <IconChevronRightLine
                      size={24}
                      aria-hidden='true'
                      className={styles.chevron}
                    />
                  </summary>
                  <p className={styles.answer}>{answer}</p>
                </details>
              ))}
            </div>
          ),
        }))}
      />
    </section>
  );
}
