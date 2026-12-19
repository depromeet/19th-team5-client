import { candidates } from '@/mocks/question-sheet/candidates';
import { myResume } from '@/mocks/waiting-room/myResume';
import { npc } from '@/mocks/waiting-room/npc';
import { getRoomParticipants } from '@/mocks/waiting-room/participants';
import type { InterviewRole } from '@/types/interview/interview';

export const portraits = {
  interviewee: '/images/signup/boyProfile.png',
  interviewer: npc.profileImageUrl,
};

const practiceName = '연습생';
export const practiceResume = { ...myResume, label: `${practiceName} (나)` };
export const practiceNpc = {
  ...npc,
  greeting:
    '마이크 없이 소리 내어 연습해요. 30초가 지나면 면접장으로 이동해요.',
};

// 역할을 바꿔도 내 연습용 이름은 유지하고, 면접자 ID는 사전 질문지와 맞춘다.
const members = getRoomParticipants('interviewee', true);
const applicants = members
  .filter(({ role }) => role === 'interviewee')
  .map((member, index) => ({ ...member, id: candidates[index].id }));
const interviewers = members.filter(({ role }) => role === 'interviewer');
export const tutorialCandidates = applicants.map(({ nickname }, index) => ({
  ...candidates[index],
  label: nickname,
}));
export const interviewees = tutorialCandidates.map(({ label, id }) => ({
  id,
  name: label,
}));

export function tutorialParticipants(role: InterviewRole) {
  const participants =
    role === 'interviewee'
      ? [...applicants, ...interviewers]
      : [...interviewers, ...applicants];
  return participants.map((member, index) => ({
    ...member,
    nickname: index === 0 ? practiceName : member.nickname,
    isMe: index === 0,
  }));
}
