import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { getMember } from '@/apis/memberApi';
import { getEvaluationStatus, submitEvaluation } from '@/apis/reviewApi';
import { getRoom } from '@/apis/roomApi';
import { useMemberReview } from '@/components/review/MemberReview';
import { interviewParts, partLabels } from '@/constants/interview-room/parts';
import { feedbackKeywords } from '@/constants/review/feedbackKeywords';
import {
  defaultIntervieweeImage,
  interviewerProfileImage,
} from '@/constants/review/feedbackProfile';
import { useCurrentMember } from '@/hooks/reservation/useMemberReservations';
import { queryClient } from '@/queries/queryClient';
import type {
  FeedbackApi,
  FeedbackMemo,
  InterviewFeedback,
} from '@/types/review';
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
  const room = useQuery(
    {
      queryKey: ['review', email, 'room', roomId],
      enabled: !!email && !!data,
      retry: false,
      queryFn: ({ signal }) => getRoom(roomId, signal),
    },
    queryClient,
  ).data;
  const member = useCurrentMember();

  const sheet = useMemo((): InterviewFeedback | undefined => {
    if (!data || !email) return;
    // 실시간 참가자와 예약을 잇는 값이 없어, 닉네임이 겹치지 않을 때만 메모를 붙인다.
    const memos = loadInterviewMemos(email, roomId);
    const unique = (nickname: string) =>
      data.interviewees.filter((p) => p.nickname === nickname).length === 1;
    return {
      draftKey: getFeedbackDraftKey(email, roomId),
      interviewer: { nickname: '', imageUrl: interviewerProfileImage },
      scheduleLabel: '',
      deadline: Date.parse(data.deadline),
      keywords: feedbackKeywords,
      interviewees: data.interviewees.map((person) => ({
        id: String(person.intervieweeId),
        nickname: person.nickname,
        imageUrl: defaultIntervieweeImage,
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
          comment: draft.comment.trim() || null,
        });
        return { ticketGranted: result.ticketGranted === 1 };
      },
      async refresh() {
        const { data } = await refetch();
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
      scheduleLabel: room?.startsAt
        ? formatSchedule(Date.parse(room.startsAt))
        : '',
    },
    api,
    notice,
    email,
  };
}
