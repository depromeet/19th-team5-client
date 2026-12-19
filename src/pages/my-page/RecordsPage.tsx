import { IconChevronDownLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { getResult, localReview } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import {
  MemberFeedback,
  useMemberReview,
} from '@/components/review/MemberReview';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { receivedReviewData } from '@/mocks/review/receivedReviewData';
import { ResultComments } from '@/pages/received-review/components/ResultComments';
import { ResultKeywords } from '@/pages/received-review/components/ResultKeywords';
import { ResultQuestions } from '@/pages/received-review/components/ResultQuestions';
import { useAuthStore } from '@/stores/authStore';
import type { InterviewRoom } from '@/types/reservation';
import { formatRoomDate, formatRoomTime } from '@/utils/reservation';
import { MemberRecords, RecordList } from './MemberRecords';
import * as styles from './MyPage.css';
import { sampleReview, useMyInterviewRecords } from './useMyInterviewRecords';

function recordingKey(email: string, roomId: string) {
  return `moing:mock:deleted-recording:${JSON.stringify([email, roomId])}`;
}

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
  const { records, now, next } = useMyInterviewRecords();
  const email = useAuthStore((state) => state.email);
  return (
    <RecordList
      now={now}
      next={next?.room}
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
  const start = Date.parse(data.room.startsAt);
  return (
    <div className={styles.detailSplit}>
      <section className={styles.panel}>
        {back}
        <h1>{formatRoomDate(start)} 면접 상세 기록</h1>
        <section>
          <h2>받은 피드백</h2>
          <MemberFeedback data={data} />
        </section>
        <section className={styles.stack}>
          <h2>내가 받은 질문</h2>
          {!data.questions.length && <p>표시할 질문이 없어요.</p>}
          {data.questions.map((q, i) => (
            <details className={styles.question} key={JSON.stringify([q, i])}>
              <summary className={styles.summary}>
                <span>
                  Q{i + 1}. {q.question}
                </span>
                <IconChevronDownLine size={18} aria-hidden />
              </summary>
              <div className={styles.answer}>
                <p>질문 의도 · {q.intent}</p>
                {q.answerGuide && (
                  <p className={styles.notice}>
                    모범 답변 방향 · {q.answerGuide}
                  </p>
                )}
              </div>
            </details>
          ))}
        </section>
      </section>
      <aside className={styles.stack}>
        <div className={styles.aside}>
          <strong>면접 정보</strong>
          <h2>{data.room.title}</h2>
          <time dateTime={data.room.startsAt}>
            {formatRoomDate(start)} {formatRoomTime(start)}
          </time>
          <div className={styles.row}>
            역할<strong>면접자</strong>
          </div>
          {data.activityLevel?.name && (
            <p>활동 레벨 · {data.activityLevel.name}</p>
          )}
          <span>면접권 {data.ticketBalance}장</span>
        </div>
        <div className={styles.more}>
          <strong>면접관 자리에도 앉아볼까요?</strong>
          <Link className={button()} to={reservationPaths.rooms}>
            다른 면접 예약
          </Link>
          <Link className={button({ variant: 'outline' })} to='/lobby'>
            로비로 돌아가기
          </Link>
        </div>
      </aside>
    </div>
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
    <RecordDetail
      key={JSON.stringify([email, room.id])}
      room={room}
      now={now}
      email={email}
    />
  );
}

function RecordDetail({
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

  return (
    <div className={styles.detailSplit}>
      <section className={styles.panel}>
        <Link to={myPagePaths.records}>‹ 면접 기록</Link>
        <h1>{formatRoomDate(room.startsAt)} 면접 상세 기록</h1>
        <section className={styles.stack}>
          <h2>받은 피드백</h2>
          {review ? (
            <>
              <p className={styles.muted}>
                목 데이터로 제공되는 피드백 예시예요.
              </p>
              <ResultKeywords keywords={review.keywords} />
              <ResultComments comments={review.comments} />
            </>
          ) : (
            <p className={styles.notice}>피드백을 기다리는 중이에요.</p>
          )}
        </section>
        {review && (
          <>
            <ResultQuestions
              questionGroups={receivedReviewData.questionGroups}
            />
            <section className={styles.stack}>
              <h2>내 답변 녹음</h2>
              {recording ? (
                <div className={styles.notice}>
                  <p className={styles.muted}>재생 예시 · 테스트 음원</p>
                  <audio
                    controls
                    className={styles.audio}
                    aria-label='답변 녹음 예시'
                    src='/audio/my-page/sample-answer.wav'
                  >
                    <track
                      kind='captions'
                      src='/audio/my-page/sample-answer.vtt'
                      srcLang='en'
                      label='English'
                    />
                  </audio>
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
              ) : (
                <p className={styles.notice}>저장된 녹음이 없어요.</p>
              )}
            </section>
          </>
        )}
      </section>
      <aside className={styles.aside}>
        <strong>면접 정보</strong>
        <div className={styles.row}>
          <span>일시</span>
          <time dateTime={new Date(room.startsAt).toISOString()}>
            {formatRoomDate(room.startsAt)} {formatRoomTime(room.startsAt)} ·
            30분
          </time>
        </div>
        <div className={styles.row}>
          <span>직군 · 역할</span>
          <strong>{room.job} · 면접자</strong>
        </div>
        <div className={styles.row}>
          <span>면접방</span>
          <strong>{room.title}</strong>
        </div>
        {review && (
          <div className={styles.row}>
            <span>녹음</span>
            <strong>{recording ? '있음' : '없음'}</strong>
          </div>
        )}
        <Link className={button()} to={reservationPaths.rooms}>
          다른 면접 예약
        </Link>
        <Link className={button({ variant: 'secondary' })} to='/lobby'>
          로비로 돌아가기
        </Link>
      </aside>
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
    </div>
  );
}
