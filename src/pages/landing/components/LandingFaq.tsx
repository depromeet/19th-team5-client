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
          '네, 서비스 소개와 3D 로비까지는 가입 없이 둘러볼 수 있어요. 예약 키오스크처럼 면접 예약에 필요한 기능은 로그인 후 이용할 수 있고, 로그인하면 보던 곳으로 바로 돌아와요.',
      },
      {
        question: '익명인데 자소서와 이력은 어떻게 쓰나요?',
        answer:
          '면접에서는 실명 대신 닉네임과 아바타로 참여해요. 등록한 경험·자기소개서·포트폴리오는 면접관에게만 보이고, 면접관은 이 내용을 읽고 사전 질문을 준비해요.\n가입할 때는 건너뛸 수 있지만, 면접자로 예약하려면 셋 중 하나 이상 등록해야 해요. 마이페이지에서 언제든 추가·수정할 수 있어요.',
      },
      {
        question: '아바타는 어떻게 변경하나요?',
        answer:
          '가입 후 아바타를 만들고, 이후 마이페이지에서 수정할 수 있어요.',
      },
      {
        question: '면접 결과는 어디서 확인하나요?',
        answer:
          '면접이 끝나면 결과 봉투가 열리면서 결과표를 받아요. 면접관이 남긴 키워드와 한 줄 평은 면접 후 24시간 안에 도착하고, 도착하면 알림으로 알려드려요. 마이페이지 > 면접 기록에서 언제든 다시 볼 수 있어요.',
      },
      {
        question: '지난 면접 기록을 다시 볼 수 있나요?',
        answer:
          '네, 마이페이지 > 면접 기록에서 면접을 누르면 받은 키워드, 한 줄 평, 내 답변 녹음을 다시 볼 수 있어요. 녹음은 대기실에서 녹음을 고른 면접만 남고, 필요 없으면 언제든 지울 수 있어요.',
      },
    ],
  },
  {
    label: '면접 진행',
    questions: [
      {
        question: '면접은 어떻게 진행되나요?',
        answer:
          '예약 시각 10분 전에 대기실이 열려요. 마이크 체크를 마치고 예약 시각 10분 뒤까지 입장해야해요\n예) 10시 예약: 9:50~10:10 입장, 10:20 시작예약 시각 20분 뒤부터 30분 동안 면접이 진행돼요.',
      },
      {
        question: '면접관이 없으면 면접을 못 보나요?',
        answer:
          '네, 면접은 실제 사람 면접관이 있어야 열려요. 시작 전까지 면접관이 모이지 않으면 면접이 취소되고,\n사용한 면접권 1장은 그대로 돌려드려요. 모집 현황은 마이페이지 > 면접 스케줄에서 확인할 수 있어요.',
      },
      {
        question: '면접 내용이 녹음되나요?',
        answer:
          '원할 때만 녹음돼요. 대기실에서 ‘내 답변 녹음’을 고르면 면접 중 내 목소리만 녹음되고,\n다른 사람의 목소리는 녹음되지 않아요. 녹음 파일은 나만 들을 수 있고 마이페이지에서 언제든 지울 수 있어요.',
      },
      {
        question: '면접관은 어떤 피드백을 남기나요?',
        answer:
          '점수 대신 키워드와 한 줄 평을 남겨요. 면접관은 답변을 들으며 잘한 점과 아쉬운 점 키워드를 체크하고,\n면접이 끝난 뒤 하루 안에 피드백을 작성해요. 피드백은 작성이 끝난 직후 알림으로 전달드려요.',
      },
      {
        question: '마이크가 잘 안 되면 어떻게 하나요?',
        answer:
          '면접에는 마이크가 꼭 필요해서, 대기실 입장 전에 마이크 체크로 녹음한 목소리를 들어보며 확인해요. 소리가 작으면 마이크 연결과 소리 크기를,\n권한이 꺼져 있으면 브라우저 설정에서 마이크를 ‘허용’으로 바꿔 주세요. 면접 중 연결이 끊겨도 다시 들어올 수 있는 시간 안에는 재입장할 수 있어요.',
      },
    ],
  },
  {
    label: '예약과 면접권',
    questions: [
      {
        question: '면접방은 언제 열리나요?',
        answer:
          '매일 오전 12시에 새로운 면접방이 열려요. 로비의 예약 키오스크에서 원하는 시간의 방을 찾아 예약할 수 있어요',
      },
      {
        question: '면접권은 어떻게 받나요?',
        answer:
          '가입하면 면접권 2장을 드려요. 이후에는 면접관으로 참여할 때마다 1장씩 받아요. 면접자로 예약할 때 1장을 사용해요.',
      },
      {
        question: '예약을 바꾸거나 취소할 수 있나요?',
        answer:
          '정원이 차서 확정되기 전까지는 마이페이지 > 면접 스케줄에서 수정·취소할 수 있고, 취소하면 사용한 면접권 1장을 돌려받아요.\n정원이 차서 확정된 뒤에는 수정·취소할 수 없어요.',
      },
      {
        question: '예약하고 못 가면 어떻게 되나요?',
        answer:
          '예약 시각 10분 뒤까지 대기실에 입장하지 않으면 노쇼로 처리돼 면접이 취소되고 경고가 1회 쌓여요. 경고가 2회 쌓이면 서비스 이용이 제한돼요.\n경고 횟수는 본인만 볼 수 있어요.',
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
