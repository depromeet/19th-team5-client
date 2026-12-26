import { useParams } from 'react-router';
import { MemberWaitingRoom } from './components/MemberWaitingRoom';

export function WaitingRoomPage() {
  const { interviewId = '' } = useParams();
  return <MemberWaitingRoom roomId={interviewId} />;
}
