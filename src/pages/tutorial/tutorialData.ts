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

export const practiceReplies: Record<string, string> = {
  'common-1': '사용자 행동을 분석해 서비스를 개선하는 디자이너입니다.',
  'common-2': '인터뷰와 화면 설계를 맡아 이탈 지점을 줄였어요.',
  'common-3': '개발자와 함께 로그를 분석해 원인을 찾았어요.',
  'common-4': '의견을 반영해 첫 화면의 선택지를 줄였어요.',
  'common-5': '두 가지 안을 직접 테스트해서 의견을 좁혔어요.',
  'custom-a-1': '예약을 시작한 사람 중 완료한 비율을 비교했어요.',
  'custom-a-2': '가설을 다시 세우고 이탈한 사용자를 인터뷰했을 거예요.',
  'custom-a-3': '필요한 표본 수를 먼저 계산하고 실험 기간을 늘렸어요.',
  'custom-b-1': '같은 유형의 화면을 만드는 데 걸린 시간을 비교했어요.',
  'custom-b-2': '구매에 영향을 준 요소를 하나씩 분리하는 게 어려웠어요.',
};
