import { QueryClientProvider } from '@tanstack/react-query';
import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
  useRevalidator,
  useRouteError,
} from 'react-router';
import { Button } from '@/components/common/Button';
import { ReviewLoadState } from '@/components/review/ReviewLoadState';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
} from '@/constants/common/paths';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { SignupPage } from '@/pages/auth/SignupPage';
import { InterviewRoomPage } from '@/pages/interview-room/InterviewRoomPage';
import { HomePage } from '@/pages/landing/HomePage';
import { LobbyBooking } from '@/pages/lobby/components/LobbyBooking';
import { LobbyPage } from '@/pages/lobby/LobbyPage';
import { MyPageLayout } from '@/pages/my-page/MyPageLayout';
import { ProfilePage } from '@/pages/my-page/ProfilePage';
import { QuestionsPage } from '@/pages/my-page/QuestionsPage';
import { RecordDetailPage, RecordsPage } from '@/pages/my-page/RecordsPage';
import { SchedulePage } from '@/pages/my-page/SchedulePage';
import { MemberPreparation } from '@/pages/reservation/components/MemberPreparation';
import { RequireReservationAccount } from '@/pages/reservation/RequireReservationAccount';
import { ReservationLayout } from '@/pages/reservation/ReservationLayout';
import { ReservationNoticesPage } from '@/pages/reservation/ReservationNoticesPage';
import { AvatarSelectionPage } from '@/pages/signup/avatar/AvatarSelectionPage';
import { VisitorPassPage } from '@/pages/signup/pass/VisitorPassPage';
import { ResumeEditorPage } from '@/pages/signup/resume/ResumeEditorPage';
import { ResumeGuidePage } from '@/pages/signup/resume-guide/ResumeGuidePage';
import { SignupLayout } from '@/pages/signup/SignupLayout';
import { TutorialPage } from '@/pages/tutorial/TutorialPage';
import { WaitingRoomPage } from '@/pages/waiting-room/WaitingRoomPage';
import { queryClient } from '@/queries/queryClient';
import {
  interviewRoomMiddleware,
  ReservationLookupError,
} from '@/utils/interviewRoomMiddleware';

const bookingRedirect = <Navigate to={reservationPaths.booking} replace />;

const routes: RouteObject[] = [
  { path: '/', Component: HomePage },
  { path: '/login', Component: LoginPage },
  { path: '/forgot-password', Component: ForgotPasswordPage },
  { path: '/reset-password', Component: ForgotPasswordPage },
  {
    path: '/signup',
    children: [
      { index: true, Component: SignupPage },
      {
        element: (
          <QueryClientProvider client={queryClient}>
            <SignupLayout />
          </QueryClientProvider>
        ),
        children: [
          { path: 'avatar', Component: AvatarSelectionPage },
          { path: 'resume-guide', Component: ResumeGuidePage },
          { path: 'resume', Component: ResumeEditorPage },
          { path: 'pass', Component: VisitorPassPage },
        ],
      },
    ],
  },
  {
    path: '/interviews/:interviewId/interview-room',
    Component: InterviewRoomPage,
  },
  {
    Component: LobbyPage,
    children: [
      { path: interviewPaths.lobbyHome, element: null },
      { path: interviewPaths.tutorial, Component: TutorialPage },
      {
        Component: RequireReservationAccount,
        children: [{ path: reservationPaths.booking, Component: LobbyBooking }],
      },
    ],
  },
  {
    Component: RequireReservationAccount,
    children: [
      {
        path: myPagePaths.profile,
        Component: MyPageLayout,
        children: [
          { index: true, Component: ProfilePage },
          { path: 'records', Component: RecordsPage },
          { path: 'records/:recordId', Component: RecordDetailPage },
          { path: 'schedule', Component: SchedulePage },
          { path: 'questions', Component: QuestionsPage },
        ],
      },
      {
        Component: ReservationLayout,
        children: [
          { path: reservationPaths.rooms, element: bookingRedirect },
          { path: reservationPaths.request, element: bookingRedirect },
          { path: '/reservations/rooms/:roomId', element: bookingRedirect },
          {
            path: '/reservations/rooms/:roomId/preparation',
            Component: MemberPreparation,
          },
          {
            path: reservationPaths.mine,
            element: <Navigate replace to={myPagePaths.schedule} />,
          },
          {
            path: reservationPaths.notifications,
            Component: ReservationNoticesPage,
          },
        ],
      },
    ],
  },
  {
    path: '/interviews/:interviewId/waiting-room',
    Component: WaitingRoomPage,
  },
  {
    path: '/write-review',
    lazy: {
      Component: async () =>
        (await import('@/pages/write-review/FeedbackPage')).FeedbackPage,
    },
    HydrateFallback: ReviewLoadState,
  },
  {
    path: '/received-review',
    lazy: {
      Component: async () =>
        (await import('@/pages/received-review/ReceivedReviewPage'))
          .ReceivedReviewPage,
    },
    HydrateFallback: ReviewLoadState,
  },
  // 등록되지 않은 경로도 미들웨어를 거친다. 대상 예약이 없으면 기존 404로 처리한다.
  {
    path: '*',
    loader: () => {
      throw new Response(null, { status: 404, statusText: 'Not Found' });
    },
  },
];

function ReservationErrorBoundary() {
  const error = useRouteError();
  const { revalidate, state } = useRevalidator();
  if (!(error instanceof ReservationLookupError)) throw error;
  return (
    <main role='alert'>
      예약 내역을 확인하지 못했어요.{' '}
      <Button disabled={state === 'loading'} onClick={() => void revalidate()}>
        다시 시도
      </Button>
    </main>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    HydrateFallback: () => null,
    // 예약 확인 이외의 오류는 기존 최상위 라우터가 처리한다.
    children: [
      {
        middleware: [interviewRoomMiddleware],
        ErrorBoundary: ReservationErrorBoundary,
        children: routes,
      },
    ],
  },
]);
