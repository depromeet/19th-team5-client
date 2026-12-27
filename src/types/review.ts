export type FeedbackDraft = {
  strengths: string[];
  improvements: string[];
  comment: string;
};

export type KeywordGroup = 'strengths' | 'improvements';
export type KeywordOption = {
  value: string;
  label: string;
  exclusive?: boolean;
};
/** 평가표 옆에 보여 주는 면접 중 메모. tag는 "1부 Q2"처럼 쓴다. */
export type FeedbackMemo = {
  id: string;
  tag: string;
  title: string;
  body: string;
};
export type FeedbackInterviewee = {
  /** 면접자 예약 ID. 평가표 제출의 intervieweeId */
  id: string;
  nickname: string;
  imageUrl: string | null;
  /** 이 면접관이 이미 평가표를 냈는지 */
  submitted: boolean;
  memos: readonly FeedbackMemo[];
};
export type InterviewFeedback = {
  /** 작성 중인 평가표를 브라우저에 저장할 때 쓰는 키 */
  draftKey: string;
  interviewer: { nickname: string; imageUrl: string | null };
  scheduleLabel: string;
  /** 평가표 마감 시각(ms). 정규방은 면접 당일 23:59:59 KST */
  deadline: number;
  interviewees: readonly FeedbackInterviewee[];
  keywords: Record<KeywordGroup, readonly KeywordOption[]>;
};
/** 평가표 제출과 제출 현황 조회. 회원은 서버로, 로컬 모의 모드는 가짜로 보낸다. */
export type FeedbackApi = {
  submit: (
    id: string,
    draft: FeedbackDraft,
  ) => Promise<{ ticketGranted: boolean }>;
  /** 서버가 기록한 제출 완료 면접자 ID. 확인하지 못하면 undefined */
  refresh: () => Promise<ReadonlySet<string> | undefined>;
  /** 지금 면접권 잔액. 확인하지 못하면 undefined */
  ticketBalance: () => Promise<number | undefined>;
};
export type ReceivedKeyword = {
  label: string;
  positive: boolean;
  count: number;
  icon: 'example' | 'delivery' | 'improvement';
};
export type QuestionGroup = {
  label: string;
  questions: { title: string; intent: string; guide: string }[];
};
export type ReceivedReview = {
  viewer: { ticketCount: number; hasUnreadNotifications: boolean };
  keywords: ReceivedKeyword[];
  comments: { id: string; author: string; text: string }[];
  questionGroups: QuestionGroup[];
  scheduleLabel: string;
  levelLabel: string;
};
