export type RoomParticipant = {
  participantId: string;
  nickname: string;
  role: 'INTERVIEWER' | 'INTERVIEWEE';
  avatar: string;
  state: string;
};
export type Movement = { x: number; z: number; yawRad: number; pose: string };
export type AvatarPosition = Movement & { participantId: string };
export type InterviewCancelReason = 'INSUFFICIENT_PARTICIPANTS' | 'ROLE_EMPTY';
type InterviewSnapshot = {
  stage: string;
  seatedParticipantIds: string[];
  currentQuestion?: { targetParticipantId: string; text: string };
  endsAt: number | null;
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
        stageEndTime,
        cancelReason,
      } = payload;
      if (
        typeof stage !== 'string' ||
        !isSeatedParticipantIds(seatedParticipantIds)
      )
        return room;
      const remaining =
        typeof stageEndTime === 'string' && typeof serverTime === 'string'
          ? Date.parse(stageEndTime) - Date.parse(serverTime)
          : NaN;
      const question =
        object(currentQuestion) &&
        typeof currentQuestion.text === 'string' &&
        typeof currentQuestion.targetParticipantId === 'string'
          ? {
              text: currentQuestion.text,
              targetParticipantId: currentQuestion.targetParticipantId,
            }
          : undefined;
      return {
        ...room,
        notice: '',
        interview: {
          stage,
          seatedParticipantIds: seatedParticipantIds ?? [],
          currentQuestion: question,
          endsAt: Number.isFinite(remaining) ? Date.now() + remaining : null,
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
        notice: '요청을 적용하지 못했어요. 현재 방 상태를 확인해 주세요.',
      };
    default:
      return room;
  }
}
