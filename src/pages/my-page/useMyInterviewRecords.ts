import { useReservationSchedule } from '@/hooks/reservation/useReservationSchedule';
import { receivedReviewData } from '@/mocks/review/receivedReviewData';
import { useReservationStore } from '@/stores/reservation/reservationStore';
import type { InterviewRoom } from '@/types/reservation';
import { interviewDuration, missingInterviewers } from '@/utils/reservation';

// shortcut: completed local bookings supply review previews until interview history is available.
export function useMyInterviewRecords() {
  const { now, upcoming } = useReservationSchedule();
  const rooms = useReservationStore((state) => state.rooms);
  const bookings = useReservationStore((state) => state.reservations);
  const completed = rooms.filter(
    (room) =>
      room.startsAt + interviewDuration <= now &&
      !missingInterviewers(room, now),
  );
  const records = completed
    .filter((room) =>
      bookings.some(
        ({ roomId, role }) => roomId === room.id && role === 'interviewee',
      ),
    )
    .sort((left, right) => right.startsAt - left.startsAt);
  return {
    records,
    interviewerCount: bookings.filter(
      ({ roomId, role }) =>
        role === 'interviewer' && completed.some((room) => room.id === roomId),
    ).length,
    now,
    next: upcoming.find(({ role }) => role === 'interviewee'),
  };
}

export function sampleReview(room: InterviewRoom, now: number) {
  return room.startsAt + 2 * interviewDuration <= now
    ? receivedReviewData
    : null;
}
