import type {
  InterviewResult,
  ResultInterviewer,
  ResultKeyword,
} from '@/apis/reviewApi';
import { feedbackKeywords } from '@/constants/review/feedbackKeywords';
import type { ReceivedKeyword } from '@/types/review';
import { formatRoomTime, recordDate } from '@/utils/reservation';

const keywordLabels = new Map<string, string>(
  [...feedbackKeywords.strengths, ...feedbackKeywords.improvements].map(
    ({ value, label }) => [value, label],
  ),
);
const keywordIcons: Partial<Record<string, ReceivedKeyword['icon']>> = {
  SPECIFIC_EXAMPLE: 'example',
  CLEAR_DELIVERY: 'delivery',
};

/** 서버 label은 개발 임시값이라 문구는 코드 기준으로 정하고, 모르는 코드만 label을 쓴다. */
export function toReceivedKeyword({
  code,
  label,
  type,
}: ResultKeyword): Omit<ReceivedKeyword, 'count'> {
  const positive = type === 'GOOD';
  return {
    label: keywordLabels.get(code) ?? label,
    positive,
    icon: keywordIcons[code] ?? (positive ? 'example' : 'improvement'),
  };
}

/** 탈퇴한 면접관은 닉네임이 없다. */
export function interviewerName({ nickname }: ResultInterviewer) {
  return nickname ?? '탈퇴한 면접관';
}

const avatarImages: Partial<Record<number, string>> = {
  1: '/images/signup/boyProfile.png',
  2: '/images/signup/girlProfile.png',
};
/** 탈퇴했거나 모르는 아바타는 기본 얼굴을 쓴다. */
export function interviewerImage({ avatarId }: ResultInterviewer) {
  return (avatarId !== null && avatarImages[avatarId]) || avatarImages[1];
}

/** 정규방은 예약 시각, 자유방은 운영자가 시작한 시각 */
export function resultStart({ room }: InterviewResult) {
  return Date.parse(room.startsAt ?? room.startedAt ?? room.endedAt);
}

/** 11.20 (금) 14:00 · 면접자 */
export function resultScheduleLabel(result: InterviewResult) {
  const start = resultStart(result);
  return `${recordDate(start).slice(5)} ${formatRoomTime(start)} · 면접자`;
}
