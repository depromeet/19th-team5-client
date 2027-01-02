import type { Avatar } from '@/types/signup';

export type RoomParticipant = {
  participantId: string;
  nickname: string;
  role: 'INTERVIEWER' | 'INTERVIEWEE';
  avatar: string;
  state: string;
};

/** 면접관의 외형은 예약별로 배정되므로 방에서 받은 값을 사용한다. */
export function getRoomAvatar({ avatar }: RoomParticipant): Avatar {
  return avatar === '2' || avatar === 'girl' ? 'girl' : 'boy';
}

export type Movement = { x: number; z: number; yawRad: number; pose: string };
export type AvatarPosition = Movement & { participantId: string };
export type InterviewCancelReason = 'INSUFFICIENT_PARTICIPANTS' | 'ROLE_EMPTY';
type InterviewSnapshot = {
  stage: string;
  seatedParticipantIds: string[];
  currentQuestion?: {
    targetParticipantId: string;
    /** 질문한 면접관. 서버가 알려 주지 않으면 없다. */
    interviewerParticipantId?: string;
    text: string;
    askTime?: string;
    receivedAt: number;
  };
  /** 착석 시작 시각을 면접 중에도 유지한다. 면접 진행 중 처음 접속하면 null이다. */
  seatingStartedAt: number | null;
  /** 지금 단계가 끝나는 시각(이 기기 시계 기준 ms) */
  endsAt: number | null;
  /** 착석 시간 1분이 지나 아직 앉지 않은 면접자를 서버가 앉혔는지 */
  autoSeated: boolean;
  /** 면접이 취소된 사유. `CANCELED` 단계에서만 서버가 알려 준다. */
  cancelReason?: InterviewCancelReason;
};

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}
// Go의 빈 착석 목록은 nil slice라 JSON null로 전달될 수 있다.
export function isSeatedParticipantIds(
  value: unknown,
): value is string[] | null {
  return (
    value === null ||
    (Array.isArray(value) && value.every((id) => typeof id === 'string'))
  );
}
function participant(value: unknown): value is RoomParticipant {
  return (
    object(value) &&
    typeof value.participantId === 'string' &&
    typeof value.nickname === 'string' &&
    (value.role === 'INTERVIEWER' || value.role === 'INTERVIEWEE') &&
    typeof value.avatar === 'string' &&
    typeof value.state === 'string'
  );
}
function position(value: unknown): value is AvatarPosition {
  return (
    object(value) &&
    typeof value.participantId === 'string' &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.z) &&
    Number.isFinite(value.yawRad) &&
    typeof value.pose === 'string'
  );
}
export const emptyRoom = {
  selfId: '',
  participants: [] as RoomParticipant[],
  positions: {} as Record<string, AvatarPosition>,
  interview: null as InterviewSnapshot | null,
  // 다음 상태가 안내를 지워도, 질문을 보낸 뒤 받은 오류는 확인할 수 있어야 한다.
  interviewErrorCount: 0,
  notice: '',
};
export function roomSnapshot(
  room: typeof emptyRoom,
  type: string,
  payload: unknown,
  isDemoRoom: boolean,
): typeof emptyRoom {
  if (!object(payload)) return room;
  switch (type) {
    case 'room.joined':
      if (typeof payload.participantId !== 'string') return room;
      // 유예 안에 다시 들어오면 같은 participantId를 받는다. 새 스냅샷이 올 때까지 화면을 유지한다.
      return payload.participantId === room.selfId
        ? { ...room, notice: '' }
        : { ...emptyRoom, selfId: payload.participantId };
    case 'room.participants': {
      const members = payload.participants;
      if (!Array.isArray(members) || !members.every(participant)) return room;
      return {
        ...room,
        participants: members,
        positions: Object.fromEntries(
          members.flatMap((p) =>
            room.positions[p.participantId]
              ? [[p.participantId, room.positions[p.participantId]]]
              : [],
          ),
        ),
      };
    }
    case 'space.state':
      if (Array.isArray(payload.avatars) && payload.avatars.every(position))
        return {
          ...room,
          positions: Object.fromEntries(
            payload.avatars.map((p) => [p.participantId, p]),
          ),
        };
      return room;
    case 'space.moved':
      return position(payload)
        ? {
            ...room,
            positions: { ...room.positions, [payload.participantId]: payload },
          }
        : room;
    case 'interview.state': {
      const {
        stage,
        seatedParticipantIds,
        currentQuestion,
        serverTime,
        stageStartTime,
        stageEndTime,
        autoSeated,
        cancelReason,
      } = payload;
      if (
        typeof stage !== 'string' ||
        !isSeatedParticipantIds(seatedParticipantIds)
      )
        return room;
      // 서버 시각과 이 기기 시계의 차이를 빼서 이 기기 시계 기준 시각으로 바꾼다.
      const toLocalTime = (time: unknown) => {
        const local =
          typeof time === 'string' && typeof serverTime === 'string'
            ? Date.now() + Date.parse(time) - Date.parse(serverTime)
            : NaN;
        return Number.isFinite(local) ? local : null;
      };
      const previousQuestion = room.interview?.currentQuestion;
      const question =
        object(currentQuestion) &&
        typeof currentQuestion.text === 'string' &&
        typeof currentQuestion.targetParticipantId === 'string'
          ? {
              text: currentQuestion.text,
              targetParticipantId: currentQuestion.targetParticipantId,
              askTime:
                typeof currentQuestion.askTime === 'string'
                  ? currentQuestion.askTime
                  : undefined,
              interviewerParticipantId:
                typeof currentQuestion.interviewerParticipantId === 'string'
                  ? currentQuestion.interviewerParticipantId
                  : undefined,
            }
          : undefined;
      const sameQuestion =
        question &&
        previousQuestion &&
        question.askTime === previousQuestion.askTime &&
        question.targetParticipantId === previousQuestion.targetParticipantId &&
        question.interviewerParticipantId ===
          previousQuestion.interviewerParticipantId &&
        question.text === previousQuestion.text;
      return {
        ...room,
        notice: '',
        interview: {
          stage,
          seatedParticipantIds: seatedParticipantIds ?? [],
          currentQuestion: question && {
            ...question,
            receivedAt: sameQuestion ? previousQuestion.receivedAt : Date.now(),
          },
          seatingStartedAt:
            stage === 'SEATING'
              ? toLocalTime(stageStartTime)
              : stage === 'INTERVIEWING'
                ? (room.interview?.seatingStartedAt ?? null)
                : null,
          endsAt: toLocalTime(stageEndTime),
          autoSeated: autoSeated === true,
          cancelReason:
            stage === 'CANCELED' &&
            (cancelReason === 'INSUFFICIENT_PARTICIPANTS' ||
              cancelReason === 'ROLE_EMPTY')
              ? cancelReason
              : undefined,
        },
      };
    }
    case 'room.error':
    case 'space.error':
    case 'interview.error':
      // A second interviewer can receive this after the successful start snapshot.
      if (
        type === 'interview.error' &&
        isDemoRoom &&
        room.interview?.stage === 'SEATING' &&
        payload.reason === 'FAILED_PRECONDITION' &&
        object(payload.metadata) &&
        payload.metadata.cause === 'stage-mismatch'
      )
        return room;
      return {
        ...room,
        interviewErrorCount:
          type === 'interview.error'
            ? room.interviewErrorCount + 1
            : room.interviewErrorCount,
        notice: '요청을 적용하지 못했어요. 현재 방 상태를 확인해 주세요.',
      };
    default:
      return room;
  }
}
