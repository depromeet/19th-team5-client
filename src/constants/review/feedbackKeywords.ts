import type { KeywordGroup, KeywordOption } from '@/types/review';

/**
 * 평가표 키워드(EVL-02). 값은 서버 `EvaluationKeyword` 코드이고,
 * 서버 `label`은 개발 임시값이라 화면 문구는 코드 기준으로 여기서 정한다.
 */
export const feedbackKeywords = {
  strengths: [
    { value: 'SPECIFIC_EXAMPLE', label: '구체적인 사례' },
    { value: 'LOGICAL_ANSWER', label: '논리적인 답변' },
    { value: 'CLEAR_DELIVERY', label: '명확한 전달' },
    { value: 'CONFIDENT_ATTITUDE', label: '자신감 있는 태도' },
    { value: 'JOB_UNDERSTANDING', label: '직무 이해도' },
  ],
  improvements: [
    { value: 'TOO_LONG', label: '답변이 길어요' },
    { value: 'LACKS_EVIDENCE', label: '근거가 부족해요' },
    { value: 'TOO_FAST', label: '말이 빨라요' },
    { value: 'LATE_CONCLUSION', label: '결론이 늦어요' },
    // 다른 아쉬운 점과 함께 보낼 수 없다.
    { value: 'NONE', label: '없어요', exclusive: true },
  ],
} as const satisfies Record<KeywordGroup, readonly KeywordOption[]>;
