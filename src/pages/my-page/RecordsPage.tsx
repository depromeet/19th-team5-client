import { Link, useParams } from 'react-router';
import { getResult } from '@/apis/reviewApi';
import { useMemberReview } from '@/components/review/MemberReview';
import { myPagePaths } from '@/constants/common/paths';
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
  // EVL-03에 따라 면접관을 특정할 수 없는 기존 합산 키워드는 탭에 배정하지 않는다.
  const labels = new Set(data.comments.map((c) => c.interviewerLabel));
  for (const keyword of data.keywords) {
    if (keyword.interviewerLabel) labels.add(keyword.interviewerLabel);
  }
  return (
    <RecordDetail
      key={recordId}
      level={data.activityLevel?.name}
      title={data.room.title}
      start={Date.parse(data.room.startsAt)}
      unassignedKeywords={data.keywords.some((k) => !k.interviewerLabel)}
      interviewers={Array.from(labels)
        .sort()
        .map((label) => ({
          label,
          comment: data.comments.find((c) => c.interviewerLabel === label)
            ?.text,
          keywords: data.keywords
            .filter((k) => k.interviewerLabel === label)
            .map((k) => ({
              label: k.label,
              positive: k.type === 'GOOD',
              icon: k.type === 'GOOD' ? 'example' : 'improvement',
            })),
          questions: [],
        }))}
      questions={data.questions}
    />
  );
}
