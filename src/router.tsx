import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate } from 'react-router';
import { offlineAuth } from '@/apis/client';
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
import { MyReservationsPage } from '@/pages/reservation/MyReservationsPage';
import { RequireReservationAccount } from '@/pages/reservation/RequireReservationAccount';
import { ReservationLayout } from '@/pages/reservation/ReservationLayout';
import { ReservationNoticesPage } from '@/pages/reservation/ReservationNoticesPage';
import { ReservationPage } from '@/pages/reservation/ReservationPage';
import { RoleSelectionPage } from '@/pages/reservation/RoleSelectionPage';
import { AvatarSelectionPage } from '@/pages/signup/avatar/AvatarSelectionPage';
import { VisitorPassPage } from '@/pages/signup/pass/VisitorPassPage';
import { ResumeEditorPage } from '@/pages/signup/resume/ResumeEditorPage';
import { ResumeGuidePage } from '@/pages/signup/resume-guide/ResumeGuidePage';
import { SignupLayout } from '@/pages/signup/SignupLayout';
import { TutorialPage } from '@/pages/tutorial/TutorialPage';
import { WaitingRoomPage } from '@/pages/waiting-room/WaitingRoomPage';
import { queryClient } from '@/queries/queryClient';

const bookingRedirect = <Navigate to={reservationPaths.booking} replace />;

export const router = createBrowserRouter([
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
          {
            path: reservationPaths.rooms,
            element: offlineAuth ? <ReservationPage /> : bookingRedirect,
          },
          {
            path: reservationPaths.request,
            element: offlineAuth ? (
              <ReservationPage request />
            ) : (
              bookingRedirect
            ),
          },
          {
            path: '/reservations/rooms/:roomId',
            element: offlineAuth ? <RoleSelectionPage /> : bookingRedirect,
          },
          {
            path: '/reservations/rooms/:roomId/preparation',
            Component: MemberPreparation,
          },
          { path: reservationPaths.mine, Component: MyReservationsPage },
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
    lazy: async () => {
      const { FeedbackPage, loader } = await import(
        '@/pages/write-review/FeedbackPage'
      );
      return { Component: FeedbackPage, loader };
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
]);
