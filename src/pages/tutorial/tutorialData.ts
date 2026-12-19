import { candidates } from '@/mocks/question-sheet/candidates';
import { myResume } from '@/mocks/waiting-room/myResume';
import { npc } from '@/mocks/waiting-room/npc';
import { getRoomParticipants } from '@/mocks/waiting-room/participants';
import type { InterviewRole } from '@/types/interview/interview';

export const questionDisplayMs = 3000;

export const portraits = {
  interviewee: '/images/signup/boyProfile.png',
  interviewer: npc.profileImageUrl,
};

export const practiceResume = {
  ...myResume,
  portfolios: [],
};
export const practiceNpc = {
  ...npc,
  greeting:
    '마이크 없이 소리 내어 연습해요. 30초가 지나면 면접장으로 이동해요.',
};

// 역할을 바꿔도 참가자의 순서와 사전 질문지의 면접자 ID를 유지한다.
const members = getRoomParticipants('interviewee', true);
const applicants = members
  .filter(({ role }) => role === 'interviewee')
  .map((member, index) => ({ ...member, id: candidates[index].id }));
const interviewers = members.filter(({ role }) => role === 'interviewer');
export const tutorialCandidates = applicants.map(({ nickname }, index) => ({
  ...candidates[index],
  experiences:
    index === 0
      ? myResume.experiences
      : [
          {
            title: '디자인 시스템 구축',
            role: '프로덕트 디자이너',
            startMonth: '2024.03',
            endMonth: '2025.12',
            description:
              '공통 컴포넌트를 정리하고 주간 디자인 리뷰를 운영해 화면 제작 시간을 절반으로 줄였어요.',
          },
        ],
  label: nickname,
}));
export const interviewees = tutorialCandidates.map(({ label, id }) => ({
  id,
  name: label,
}));

export function tutorialParticipants(role: InterviewRole) {
  const me = role === 'interviewee' ? applicants[0] : interviewers[0];
  return [...applicants, ...interviewers].map((member) => ({
    ...member,
    isMe: member === me,
    isReady: member !== me,
  }));
}
