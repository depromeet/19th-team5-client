import {
  defaultIntervieweeImage,
  interviewerProfileImage,
} from '@/constants/review/feedbackProfile';
import type { InterviewFeedback } from '@/types/review';

const interviewees = [
  { id: 'a', nickname: '차분한 수달' },
  { id: 'b', nickname: '씩씩한 토끼' },
] as const;

const memos = {
  a: [
    [
      '1부 Q2',
      '몰입했던 경험',
      '결론부터 말해서 좋았음. 다만 팀 프로젝트에서 본인이 맡은 역할이 흐릿하게 들림. 3부에서 기여한 부분을 수치로 다시 물어보기.',
    ],
    [
      '1부 Q3',
      '도움을 받은 경험',
      '선배에게 피드백을 요청한 과정이 구체적이었음. 감사 표현까지 언급해서 협업 태도가 좋아 보임.',
    ],
    [
      '2부 Q1',
      'A/B 테스트 결과',
      '가설 설정은 명확했으나 결과 해석에서 표본 크기 언급이 없었음. 실패 원인을 데이터로 설명하는지 꼬리질문으로 확인 필요. 말 속도가 조금 빠른 편.',
    ],
    [
      '2부 Q2',
      '지표 설계',
      '전환율 외에 리텐션 지표까지 제시함. 근거가 명확하고 실무 이해도가 높아 보임.',
    ],
    [
      '3부 Q1',
      '팀 기여도',
      '본인이 제안한 개선과 팀의 성과를 구분해서 설명했음.',
    ],
  ],
  b: [
    [
      '1부 Q1',
      '협업 경험',
      '의견이 다른 팀원의 이야기를 먼저 들은 과정이 인상적이었음.',
    ],
    [
      '2부 Q1',
      '우선순위 설정',
      '고객 영향과 개발 비용을 기준으로 우선순위를 설명했음.',
    ],
  ],
};

export const writeReviewData: Pick<
  InterviewFeedback,
  'interviewees' | 'interviewer' | 'scheduleLabel'
> & { durationMinutes: number; ticketBalance: number } = {
  interviewees: interviewees.map((person) => ({
    ...person,
    imageUrl: defaultIntervieweeImage,
    submitted: false,
    memos: memos[person.id].map(([tag, title, body]) => ({
      id: tag,
      tag,
      title,
      body,
    })),
  })),
  interviewer: {
    nickname: '단단한 곰',
    imageUrl: interviewerProfileImage,
  },
  durationMinutes: 5,
  scheduleLabel: '11.20 (월) 14:00',
  ticketBalance: 3,
};
