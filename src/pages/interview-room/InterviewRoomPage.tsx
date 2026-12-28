import { Navigate, useParams } from 'react-router';
import { interviewPaths } from '@/constants/common/paths';

export function InterviewRoomPage() {
  const { interviewId = '' } = useParams();
  return <Navigate replace to={interviewPaths.waitingRoom(interviewId)} />;
}
