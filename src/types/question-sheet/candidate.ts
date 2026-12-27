import type { Avatar } from '@/types/signup';

/** 자기소개서 한 문항. 서버 자기소개서는 문항 제목 없이 본문만 온다. */
export type ResumeAnswer = { question?: string; answer: string };

/** 이력 한 줄. 끝난 달이 없으면 지금 하고 있는 일이다. */
export type ResumeExperience = {
  title: string;
  role: string;
  startMonth: string;
  endMonth: string | null;
  description: string;
};

/** 포트폴리오 파일. 내려받기 주소는 expiresAt이 지나면 쓸 수 없다. */
export type ResumePortfolio = {
  fileName: string;
  downloadUrl: string;
  expiresAt: string;
};

/** 본인 서류 API는 파일 ID를 주며, 열 때만 임시 주소를 요청한다. */
export type CandidatePortfolio =
  | ResumePortfolio
  | { fileName: string; memberFileId: number };

/** 면접관이 2부 질문을 만들 때 보는 면접자 서류 */
export type Candidate = {
  id: string;
  label: string;
  avatar?: Avatar;
  summary: string;
  resume: readonly ResumeAnswer[];
  /** 서버에서 받은 서류에만 있다. 있으면 이력·포트폴리오 탭을 연다. */
  experiences?: readonly ResumeExperience[];
  portfolios?: readonly CandidatePortfolio[];
};
