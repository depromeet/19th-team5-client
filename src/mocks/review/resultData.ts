import type { InterviewResult } from '@/apis/reviewApi';

/** 로컬 모의 모드의 결과 봉투. 서버 응답과 같은 모양이다. */
export const resultData: InterviewResult = {
  room: {
    title: '인성면접 A룸',
    scheduleType: 'REGULAR',
    startsAt: '2026-11-20T05:00:00Z',
    startedAt: null,
    endedAt: '2026-11-20T05:50:00Z',
    durationMinutes: 30,
  },
  resultOpenedAt: '2026-11-20T06:10:00Z',
  interviewers: [
    {
      interviewerId: 701,
      liked: false,
      nickname: '단단한 곰',
      avatarId: 1,
      keywords: [
        { code: 'SPECIFIC_EXAMPLE', label: '구체적인 사례', type: 'GOOD' },
        { code: 'CLEAR_DELIVERY', label: '명확한 전달', type: 'GOOD' },
        {
          code: 'LACKS_EVIDENCE',
          label: '근거가 부족해요',
          type: 'IMPROVEMENT',
        },
      ],
      comment:
        '사례가 구체적이라 이해가 쉬웠어요. 다만 결과를 숫자로 먼저 말해 주면 더 설득력 있을 것 같아요. 협업에서 내 역할을 조금 더 강조해 보세요.',
    },
    {
      interviewerId: 702,
      liked: false,
      nickname: '차분한 수달',
      avatarId: 2,
      keywords: [
        { code: 'LOGICAL_ANSWER', label: '논리적인 답변', type: 'GOOD' },
        { code: 'NONE', label: '없어요', type: 'IMPROVEMENT' },
      ],
      comment: null,
    },
  ],
  questions: [
    {
      questionId: '1',
      text: '다른 사람에게 도움을 받아 성과를 낸 경험이 있나요?',
      askedAt: '2026-11-20T05:22:00Z',
    },
    {
      questionId: '2',
      text: '팀원과 의견이 달랐을 때 어떻게 조율했나요?',
      askedAt: '2026-11-20T05:30:00Z',
    },
    {
      questionId: '3',
      text: '팀의 성과에 어떤 기여를 했나요?',
      askedAt: '2026-11-20T05:41:00Z',
    },
  ],
  intervieweeCount: 3,
  interviewerCount: 1,
  ticketBalance: 2,
};
