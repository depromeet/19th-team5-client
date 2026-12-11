import type { Candidate } from '@/types/question-sheet/candidate';
import { candidates } from './candidates';

/** 로컬 UI 미리보기 전용 서류. 실제 계정의 서류를 저장하거나 변경하지 않는다. */
export const interviewerPreviewCandidates: readonly Candidate[] =
  candidates.map((candidate, index) => ({
    ...candidate,
    resume: candidate.resume.slice(0, 2),
    experiences:
      index === 0
        ? [
            {
              title: '좌석 예약 서비스 리디자인',
              role: 'UX 디자이너',
              startMonth: '2025.03',
              endMonth: '2025.08',
              description:
                '사용자 인터뷰 12건으로 예약 이탈 지점을 찾고, 예약 완료율을 18% 높였어요.',
            },
            {
              title: '교내 공모전 앱 기획',
              role: '기획자',
              startMonth: '2024.09',
              endMonth: '2024.10',
              description:
                '4명이 함께 캠퍼스 분실물 찾기 앱을 기획해 공모전 우수상을 받았어요.',
            },
          ]
        : [],
    portfolios:
      index === 0
        ? [{ fileName: '포트폴리오_2026.pdf', downloadUrl: '', expiresAt: '' }]
        : [],
  }));
