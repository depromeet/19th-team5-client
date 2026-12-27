import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  getResult,
  type InterviewResult,
  localReview,
  setInterviewerLike,
} from '@/apis/reviewApi';
import { GNB } from '@/components/common/GNB';
import { useMemberReview } from '@/components/review/MemberReview';
import { ReviewLayout } from '@/components/review/ReviewLayout';
import * as styles from '@/components/review/ReviewLayout.css';
import { gnbLabels } from '@/constants/common/gnbLabels';
import {
  interviewPaths,
  myPagePaths,
  reservationPaths,
} from '@/constants/common/paths';
import { useTicketBalance } from '@/hooks/reservation/useMemberReservations';
import { resultData } from '@/mocks/review/resultData';
import { queryClient } from '@/queries/queryClient';
import { resultScheduleLabel } from '@/utils/receivedResult';
import { type LikeHandler, ResultFeedback } from './components/ResultFeedback';
import { ResultQuestions } from './components/ResultQuestions';
import { ResultSummary } from './components/ResultSummary';
import { reviewSheet } from './ReceivedReviewPage.css';

export function ReceivedReviewPage() {
  return localReview ? <LocalResult /> : <MemberResult />;
}

function withLike(
  result: InterviewResult,
  interviewerId: number,
  liked: boolean,
): InterviewResult {
  return {
    ...result,
    interviewers: result.interviewers.map((item) =>
      item.interviewerId === interviewerId ? { ...item, liked } : item,
    ),
  };
}

function ResultHeader({ ticketCount }: { ticketCount?: number }) {
  const navigate = useNavigate();
  return (
    <GNB
      variant='member'
      labels={gnbLabels.member}
      ticketCount={ticketCount}
      lobbyTo={interviewPaths.lobbyHome}
      myPageTo={myPagePaths.profile}
      notificationsTo={reservationPaths.notifications}
      onBookInterview={() => navigate(reservationPaths.rooms)}
    />
  );
}

/** 결과 봉투(EVL-03). 면접관별 키워드·한 줄 평, 받은 질문, 좋아요 */
function ResultView({
  result,
  onLike,
}: {
  result: InterviewResult;
  onLike: LikeHandler;
}) {
  return (
    <>
      <article className={reviewSheet}>
        <h1 className={styles.heading}>수고했어요! 결과를 확인해요</h1>
        <ResultFeedback interviewers={result.interviewers} onLike={onLike} />
        <ResultQuestions questions={result.questions} />
      </article>
      <ResultSummary scheduleLabel={resultScheduleLabel(result)} />
    </>
  );
}

function LocalResult() {
  const [result, setResult] = useState(resultData);
  return (
    <ReviewLayout header={<ResultHeader ticketCount={result.ticketBalance} />}>
      <main className={styles.layout}>
        <ResultView
          result={result}
          onLike={async ({ interviewerId }, liked) =>
            setResult((current) => withLike(current, interviewerId, liked))
          }
        />
      </main>
    </ReviewLayout>
  );
}

function MemberResult() {
  const [params] = useSearchParams();
  const id = params.get('reservationId') ?? '';
  const { data, notice, email } = useMemberReview(id, 'result', getResult);
  const balance = useTicketBalance();
  return (
    <ReviewLayout
      header={<ResultHeader ticketCount={balance ?? data?.ticketBalance} />}
    >
      <main className={styles.layout}>
        {notice || !data ? (
          <section className={styles.card}>{notice}</section>
        ) : (
          <ResultView
            key={JSON.stringify([email, id])}
            result={data}
            onLike={async ({ interviewerId }, liked) => {
              await setInterviewerLike(id, interviewerId, liked);
              const queryKey = ['review', email, 'result', id];
              await queryClient.cancelQueries({ queryKey, exact: true });
              queryClient.setQueryData<InterviewResult>(
                queryKey,
                (current) => current && withLike(current, interviewerId, liked),
              );
            }}
          />
        )}
      </main>
    </ReviewLayout>
  );
}
