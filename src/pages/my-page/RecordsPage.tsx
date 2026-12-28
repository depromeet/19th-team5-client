import { Link, useParams } from 'react-router';
import { getResult } from '@/apis/reviewApi';
import { useMemberReview } from '@/components/review/MemberReview';
import { myPagePaths } from '@/constants/common/paths';
import {
  interviewerImage,
  interviewerName,
  resultStart,
  toReceivedKeyword,
} from '@/utils/receivedResult';
import { RecordDetail } from './components/RecordDetail';
import { MemberRecords } from './MemberRecords';
import * as styles from './MyPage.css';

export function RecordsPage() {
  return <MemberRecords />;
}
export function RecordDetailPage() {
  const { recordId } = useParams();
  const { data, notice } = useMemberReview(recordId ?? '', 'result', getResult);
  const back = <Link to={myPagePaths.records}>‹ 면접 기록</Link>;
  if (notice || !data)
    return (
      <section className={styles.panel}>
        {back}
        <h1>면접 상세 기록</h1>
        <div className={styles.empty}>{notice}</div>
      </section>
    );
  // EVL-03: 키워드와 한 줄 평은 평가표를 낸 면접관별로 온다.
  return (
    <RecordDetail
      key={recordId}
      title={data.room.title}
      start={resultStart(data)}
      durationMinutes={data.room.durationMinutes}
      interviewers={data.interviewers.map((interviewer) => ({
        id: interviewer.interviewerId,
        label: interviewerName(interviewer),
        imageUrl: interviewerImage(interviewer),
        comment: interviewer.comment ?? undefined,
        keywords: interviewer.keywords.map(toReceivedKeyword),
        questions: [],
      }))}
      questions={data.questions.map(({ questionId, text }) => ({
        id: questionId,
        question: text,
      }))}
    />
  );
}
