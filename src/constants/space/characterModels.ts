import type { InterviewRole } from '@/types/interview/interview';
import type { Avatar } from '@/types/signup';
import type { CharacterKind } from '@/types/space/character';

export const characterModels: Record<CharacterKind, string> = {
  'interviewee-male': '/models/moing/candidate.glb',
  'interviewee-female': '/models/moing/female-candidate.glb',
  'interviewer-male': '/models/moing/male-interviewer.glb',
  'interviewer-female': '/models/moing/female-interviewer.glb',
  'interview-assistant': '/models/moing/interview-assistant.glb',
  bitnari: '/models/moing/lobby-npc-bitnari.glb',
  hamster: '/models/moing/lobby-npc-hamster.glb',
};

/** 참가 역할과 가입 때 고른 아바타로 캐릭터 모델을 고른다. */
export const characterKinds = {
  interviewee: { boy: 'interviewee-male', girl: 'interviewee-female' },
  interviewer: { boy: 'interviewer-male', girl: 'interviewer-female' },
} as const satisfies Record<InterviewRole, Record<Avatar, CharacterKind>>;

// 새 인물 모델은 발밑이 원점이고 키가 약 6 유닛이다.
export const characterScale = 1 / 3;
export const characterSitDrop = 0.34;
export const characterRadius = 0.4;
export const characterHeight = 2;
export const characterEyeHeight = 1.5;
