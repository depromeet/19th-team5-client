import { useMemo } from 'react';
import { getMember } from '@/apis/memberApi';
import { getEvaluationStatus, submitEvaluation } from '@/apis/reviewApi';
import { useMemberReview } from '@/components/review/MemberReview';
import { interviewParts, partLabels } from '@/constants/interview-room/parts';
import { feedbackKeywords } from '@/constants/review/feedbackKeywords';
import { interviewerProfileImage } from '@/constants/review/feedbackProfile';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import {
  useCurrentMemberQuery,
  useMemberRoomBooking,
} from '@/hooks/reservation/useMemberReservations';
import { failedReads, queryClient } from '@/queries/queryClient';
import type {
  FeedbackApi,
  FeedbackMemo,
  InterviewFeedback,
} from '@/types/review';
import { toSingleLineComment } from '@/utils/feedbackComment';
import { getFeedbackDraftKey } from '@/utils/feedbackDraftStorage';
import {
  loadInterviewMemos,
  type StoredInterviewMemo,
} from '@/utils/interviewMemoStorage';

const scheduleFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "11.20 (월) 14:00"처럼 쓴다. */
function formatSchedule(timestamp: number) {
  const parts = Object.fromEntries(
    scheduleFormat
      .formatToParts(timestamp)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.month}.${parts.day} (${parts.weekday}) ${parts.hour}:${parts.minute}`;
}

function toFeedbackMemos(
  memos: readonly StoredInterviewMemo[],
): FeedbackMemo[] {
  return [...memos]
    .sort(
      (a, b) =>
        interviewParts.indexOf(a.part) - interviewParts.indexOf(b.part) ||
        a.questionNumber - b.questionNumber,
    )
    .map(({ part, questionNumber, title, text }) => ({
      id: `${part}-${questionNumber}`,
      tag: `${partLabels[part].order} Q${questionNumber}`,
      title: title ?? partLabels[part].title,
      body: text,
    }));
}

/** 회원 평가 화면의 평가표와 제출 API. 서버의 제출 현황과 마감을 기준으로 한다. */
export function useMemberFeedback(roomId: string) {
  const { data, notice, refetch, email } = useMemberReview(
    roomId,
    'evaluations',
    getEvaluationStatus,
  );
  const { booking, failures: bookingFailures } = useMemberRoomBooking(roomId);
  const startsAt = booking?.room.startsAt;
  const account = useCurrentMemberQuery();
  const member = account.data;

  const sheet = useMemo((): InterviewFeedback | undefined => {
    const deadline = data?.deadline;
    if (!data || !deadline || !email) return;
    // 실시간 참가자와 예약을 잇는 값이 없어, 닉네임이 겹치지 않을 때만 메모를 붙인다.
    const memos = loadInterviewMemos(email, roomId);
    const unique = (nickname: string) =>
      data.interviewees.filter((p) => p.nickname === nickname).length === 1;
    return {
      draftKey: getFeedbackDraftKey(email, roomId),
      interviewer: { nickname: '', imageUrl: interviewerProfileImage },
      scheduleLabel: '',
      deadline: Date.parse(deadline),
      keywords: feedbackKeywords,
      interviewees: data.interviewees.map((person) => ({
        id: String(person.intervieweeId),
        nickname: person.nickname,
        imageUrl: getCharacterPortrait(
          'interviewee',
          person.avatarId === 2 ? 'girl' : 'boy',
        ),
        submitted: person.submitted,
        memos:
          unique(person.nickname) && memos[person.nickname]
            ? toFeedbackMemos(memos[person.nickname])
            : [],
      })),
    };
  }, [data, email, roomId]);

  const api = useMemo(
    (): FeedbackApi => ({
      async submit(id, draft) {
        const result = await submitEvaluation(roomId, {
          intervieweeId: Number(id),
          goodKeywords: draft.strengths,
          improvementKeywords: draft.improvements,
          // 예전에 저장한 작성 중 평가표에는 제어 문자가 남아 있을 수 있다.
          comment: toSingleLineComment(draft.comment).trim() || null,
        });
        return { ticketGranted: result.ticketGranted === 1 };
      },
      async refresh() {
        const { data, isError } = await refetch();
        if (isError) return undefined;
        return data
          ? new Set(
              data.interviewees
                .filter((p) => p.submitted)
                .map((p) => String(p.intervieweeId)),
            )
          : undefined;
      },
      async ticketBalance() {
        const latest = await getMember();
        queryClient.setQueryData(['ticket-balance', email], latest);
        return latest.ticketBalance;
      },
    }),
    [roomId, refetch, email],
  );

  return {
    sheet: sheet && {
      ...sheet,
      // 방·내 정보는 늦게 와도 되므로 평가표를 기다리게 하지 않는다.
      interviewer: { ...sheet.interviewer, nickname: member?.nickname ?? '' },
      // 시작 전 자유방은 일정이 없어 비워 둔다.
      scheduleLabel: startsAt ? formatSchedule(Date.parse(startsAt)) : '',
    },
    api,
    // 일정처럼 마감도 자유방이 시작돼야 정해진다. 그 전에는 서버가 제출을 받지 않는다.
    failures: [...bookingFailures, ...failedReads(account)],
    notice:
      notice ??
      (data?.deadline === null
        ? '아직 평가할 수 없어요. 면접을 마치면 평가표를 작성할 수 있어요.'
        : undefined),
    email,
  };
}
