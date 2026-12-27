import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { getResult, localReview } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { useMemberReview } from '@/components/review/MemberReview';
import { myPagePaths } from '@/constants/common/paths';
import { receivedReviewData } from '@/mocks/review/receivedReviewData';
import { useAuthStore } from '@/stores/authStore';
import { recordingKey } from '@/stores/reservation/reservationStore';
import type { InterviewRoom } from '@/types/reservation';
import {
  interviewerImage,
  interviewerName,
  resultStart,
  toReceivedKeyword,
} from '@/utils/receivedResult';
import { RecordDetail } from './components/RecordDetail';
import { MemberRecords, RecordList } from './MemberRecords';
import * as styles from './MyPage.css';
import { sampleReview, useMyInterviewRecords } from './useMyInterviewRecords';

function hasRecording(email: string, room: InterviewRoom) {
  try {
    return (
      Boolean(room.hasSampleRecording) &&
      localStorage.getItem(recordingKey(email, room.id)) !== '1'
    );
  } catch {
    return false;
  }
}

export function RecordsPage() {
  return localReview ? <LocalRecords /> : <MemberRecords />;
}
function LocalRecords() {
  const { records, now } = useMyInterviewRecords();
  const email = useAuthStore((state) => state.email);
  return (
    <RecordList
      now={now}
      items={records.map((room) => ({
        ...room,
        recording: Boolean(email && hasRecording(email, room)),
        review: sampleReview(room, now),
      }))}
    />
  );
}

export function RecordDetailPage() {
  return localReview ? <LocalRecordDetail /> : <MemberRecordDetail />;
}

function MemberRecordDetail() {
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
function LocalRecordDetail() {
  const { recordId } = useParams();
  const { records, now } = useMyInterviewRecords();
  const email = useAuthStore((state) => state.email);
  const room = records.find(({ id }) => id === recordId);
  if (!room || !email)
    return (
      <section className={styles.panel}>
        <h1>면접 기록을 찾을 수 없어요.</h1>
        <Link to={myPagePaths.records}>면접 기록 목록</Link>
      </section>
    );
  return (
    <SampleDetail
      key={JSON.stringify([email, room.id])}
      room={room}
      now={now}
      email={email}
    />
  );
}

function SampleDetail({
  room,
  now,
  email,
}: {
  room: InterviewRoom;
  now: number;
  email: string;
}) {
  const review = sampleReview(room, now);
  const [recording, setRecording] = useState(() => hasRecording(email, room));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  function deleteRecording() {
    try {
      localStorage.setItem(recordingKey(email, room.id), '1');
      setRecording(false);
      setConfirming(false);
    } catch {
      setError('녹음을 삭제하지 못했어요. 다시 시도해 주세요.');
    }
  }

  const { comments, questionGroups, keywords } = receivedReviewData;
  const interviewers = comments.map(({ author, text }, index) => ({
    id: index,
    label: author,
    imageUrl: '/images/kimDaeriProfile.png',
    comment: text,
    keywords: (index === 0 ? keywords : keywords.slice(0, 2)).map(
      ({ icon, label, positive }) => ({ icon, label, positive }),
    ),
    questions: (index === 0
      ? [...questionGroups[0].questions, ...questionGroups[2].questions]
      : questionGroups[1].questions
    ).map((q) => ({
      question: q.title,
      intent: q.intent,
      answerGuide: q.guide,
    })),
  }));
  return (
    <>
      <RecordDetail
        title={room.title}
        start={room.startsAt}
        durationMinutes={30}
        pending={!review}
        recording={recording}
        interviewers={interviewers}
      >
        {recording && (
          <div className={styles.row}>
            <span className={styles.muted}>재생 예시 · 테스트 음원</span>
            <Button
              variant='ghost'
              onClick={() => {
                setError('');
                setConfirming(true);
              }}
            >
              녹음 삭제
            </Button>
          </div>
        )}
      </RecordDetail>
      <Dialog
        closedby='closerequest'
        isOpen={confirming}
        onCancel={() => setConfirming(false)}
      >
        <Dialog.Header>녹음을 삭제할까요?</Dialog.Header>
        <Dialog.Description>
          삭제한 녹음은 다시 들을 수 없어요.
        </Dialog.Description>
        {error && <Dialog.Body role='alert'>{error}</Dialog.Body>}
        <Dialog.Footer>
          <Button variant='outline' onClick={() => setConfirming(false)}>
            취소
          </Button>
          <Button variant='danger' onClick={deleteRecording}>
            삭제
          </Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
