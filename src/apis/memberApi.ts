import { signupMock } from '@/mocks/signupMock';
import { updateSignupProgress } from '@/stores/signup/signupStorage';
import type { ResumeSubmission } from '@/types/signup';
import { apiClient } from './client';

export type Member = {
  ticketBalance?: number;
  email: string;
  avatarId: 1 | 2 | null;
  nickname: string | null;
  createdAt: string;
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
  const { initialPassProgress } = await signupMock.getOptions();
  return updateSignupProgress(email, (current) => {
    if (!nickname || !avatarId) return { pass: undefined };
    const avatar = avatarId === 1 ? 'boy' : 'girl';
    return {
      avatar: { nickname, avatar },
      pass: {
        nickname,
        avatar,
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
  careerLevel: string,
) {
  return (
    await apiClient.post<Member>('/api/v1/members/me/onboarding', {
      nickname,
      avatarId,
      careerLevel,
    })
  ).data;
}
