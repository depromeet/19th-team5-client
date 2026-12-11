import type { Candidate } from '@/types/question-sheet/candidate';
import { candidates } from './candidates';
import { sampleHistory } from './sampleHistory';

/** 로컬 UI 미리보기 전용 서류. 실제 계정의 서류를 저장하거나 변경하지 않는다. */
export const interviewerPreviewCandidates: readonly Candidate[] =
  candidates.map((candidate, index) => ({
    ...candidate,
    resume: candidate.resume.slice(0, 2),
    ...(index === 0 ? sampleHistory : { experiences: [], portfolios: [] }),
  }));
