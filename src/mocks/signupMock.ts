import { useAuthStore } from '@/stores/authStore';
import { updateSignupProgress } from '@/stores/signup/signupStorage';
import type {
  IssuedPass,
  SignupDataSource,
  SignupOptions,
} from '@/types/signup';

const nicknames = [
  '차분한수달',
  '씩씩한토끼',
  '웃는펭귄',
  '당찬고래',
  '반짝여우',
  '느긋한곰',
];

const initialPassProgress = {
  level: 1,
  interviewCount: 0,
  ticketCount: 2,
  noShowCount: 0,
  noShowLimit: 2,
};

const signupOptions: SignupOptions = {
  careers: [
    { id: 'entry', label: '신입' },
    { id: 'one-to-three', label: '1–3년' },
    { id: 'three-plus', label: '3년 이상' },
  ],
  previewJobLabel: '디자인 · 신입',
  navigation: {
    ticketCount: initialPassProgress.ticketCount,
    hasUnreadNotifications: true,
  },
  passLevels: [
    { level: 1, label: '지원자', minInterviews: 0 },
    { level: 2, label: '서류 합격자', minInterviews: 3 },
    { level: 3, label: '1차 합격자', minInterviews: 8 },
    { level: 4, label: '최종 합격자', minInterviews: 15 },
    { level: 5, label: '면접 마스터', minInterviews: 30 },
  ],
  initialPassProgress,
};

export const signupMock: SignupDataSource = {
  async getOptions() {
    return signupOptions;
  },
  async suggestNickname(currentNickname) {
    const available = nicknames.filter(
      (nickname) => nickname !== currentNickname,
    );
    return available[Math.floor(Math.random() * available.length)];
  },
  async completeSignup({ avatar, nickname, careerId, resume }) {
    const { email } = useAuthStore.getState();
    if (!email) throw new Error('로그인 정보가 없어요.');
    const pass: IssuedPass = {
      avatar,
      nickname,
      careerId,
      issuedAt: Date.now(),
      progress: { ...initialPassProgress },
    };
    const progress = await updateSignupProgress(email, (current) =>
      current.pass ? {} : { avatar: { avatar, nickname }, pass, resume },
    );
    return progress.pass ?? pass;
  },
};
