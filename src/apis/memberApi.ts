import { signupMock } from '@/mocks/signupMock';
import { updateSignupProgress } from '@/stores/signup/signupStorage';
import type { ResumeSubmission } from '@/types/signup';
import { apiClient } from './client';

const levels = new Map([
  ['entry', 'UNDER_1Y'],
  ['one-to-three', 'Y1_TO_3'],
  ['three-plus', 'OVER_3Y'],
]);

export type Member = {
  ticketBalance?: number;
  email: string;
  avatarId: 1 | 2 | null;
  nickname: string | null;
  createdAt: string;
  careerLevel: string | null;
};
export async function getMember(signal?: AbortSignal) {
  return (await apiClient.get<Member>('/api/v1/members/me', { signal })).data;
}

export async function saveMemberProgress(
  member: Member,
  resume?: ResumeSubmission,
) {
  const { email, avatarId, nickname, createdAt } = member;
  if (!email) throw new Error('Missing member email');
  const careerId = Array.from(levels).find(
    ([, level]) => level === member.careerLevel,
  )?.[0];
  const { initialPassProgress } = await signupMock.getOptions();
  return updateSignupProgress(email, (current) => {
    if (!nickname || !avatarId) return { pass: undefined };
    const avatar = avatarId === 1 ? 'boy' : 'girl';
    return {
      avatar: { nickname, avatar },
      pass: {
        nickname,
        avatar,
        careerId: careerId ?? current.pass?.careerId,
        issuedAt: current.pass?.issuedAt ?? Date.parse(createdAt),
        progress: current.pass?.progress ?? initialPassProgress,
      },
      ...(resume && { resume }),
    };
  });
}

export async function onboard(
  nickname: string,
  avatarId: number,
  careerId: string,
) {
  const careerLevel = levels.get(careerId);
  if (!careerLevel) throw new Error('Invalid career level');
  return (
    await apiClient.post<Member>('/api/v1/members/me/onboarding', {
      nickname,
      avatarId,
      careerLevel,
    })
  ).data;
}
