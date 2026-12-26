/** 대기실·면접방의 역할은 주소가 아니라 예약에서 정해진다. */
export const interviewPaths = {
  waitingRoom: (interviewId: string) =>
    `/interviews/${interviewId}/waiting-room`,
  interviewRoom: (interviewId: string) =>
    `/interviews/${encodeURIComponent(interviewId)}/interview-room`,
  /** 면접이 끝난 뒤 돌아가는 로비 */
  lobbyHome: '/lobby',
  tutorial: '/tutorial',
  /** 면접관이 면접자를 평가하는 화면 */
  writeReview: '/write-review',
  /** 면접자가 면접관에게 받은 평가(결과)를 보는 화면 */
  receivedReview: '/received-review',
};

export const signupPaths = {
  account: '/signup',
  avatar: '/signup/avatar',
  resumeGuide: '/signup/resume-guide',
  resume: '/signup/resume',
  pass: '/signup/pass',
} as const;

export const reservationPaths = {
  booking: '/lobby/booking',
  rooms: '/reservations',
  request: '/reservations/request',
  room: (id: string) => `/reservations/rooms/${encodeURIComponent(id)}`,
  questionSheet: (roomId: string) =>
    `/lobby?${new URLSearchParams({ questionSheet: roomId })}`,
  mine: '/reservations/mine',
  notifications: '/notifications',
} as const;

export const myPagePaths = {
  profile: '/my-page',
  records: '/my-page/records',
  record: (id: string) => `/my-page/records/${encodeURIComponent(id)}`,
  schedule: '/my-page/schedule',
  questions: '/my-page/questions',
} as const;
