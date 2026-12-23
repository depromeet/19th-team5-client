import { create } from 'zustand';

type RecordingConsentState = {
  /** 면접 ID별 답변 녹음 동의. 고르지 않았으면 키가 없다. */
  consents: Record<string, boolean>;
  setConsent: (interviewId: string, agreed: boolean) => void;
};

/**
 * 대기실 마이크 체크에서 고른 답변 녹음 동의. 면접 중 녹음(INT-14)이 생기면 여기서 읽는다.
 * 서버에 저장하는 API가 없어서 이 탭에서만 유지한다.
 */
export const useRecordingConsentStore = create<RecordingConsentState>()(
  (set) => ({
    consents: {},
    setConsent: (interviewId, agreed) =>
      set(({ consents }) => ({
        consents: { ...consents, [interviewId]: agreed },
      })),
  }),
);
