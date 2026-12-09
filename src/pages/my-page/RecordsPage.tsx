import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { localReview } from '@/apis/reviewApi';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Dialog } from '@/components/common/Dialog';
import { Tag } from '@/components/common/Tag';
import { MemberResult } from '@/components/review/MemberReview';
import { myPagePaths, reservationPaths } from '@/constants/common/paths';
import { receivedReviewData } from '@/mocks/review/receivedReviewData';
import { ResultComments } from '@/pages/received-review/components/ResultComments';
import { ResultKeywords } from '@/pages/received-review/components/ResultKeywords';
import { ResultQuestions } from '@/pages/received-review/components/ResultQuestions';
import { useAuthStore } from '@/stores/authStore';
import type { InterviewRoom } from '@/types/reservation';
import { formatRoomDate, formatRoomTime } from '@/utils/reservation';
import { MemberRecords } from './MemberRecords';
import * as styles from './MyPage.css';
import { PeriodSelect, periodStart } from './PeriodSelect';
import { sampleReview, useMyInterviewRecords } from './useMyInterviewRecords';

const monthLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
});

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
  const [months, setMonths] = useState(3);
  const { records, now, next } = useMyInterviewRecords();
  const email = useAuthStore((state) => state.email);
  const filtered = records.filter(
    ({ startsAt }) => startsAt >= periodStart(now, months),
  );
  const groups = new Map<string, InterviewRoom[]>();
  for (const room of filtered) {
    const month = monthLabel.format(room.startsAt);
    const group = groups.get(month);
    if (group) group.push(room);
    else groups.set(month, [room]);
  }

  return (
    <section className={styles.panel}>
      <header className={styles.stack}>
        <h1>면접 기록</h1>
        <p className={styles.muted}>면접자로 참여한 면접을 모아볼 수 있어요.</p>
      </header>
      {next && (
        <article className={styles.banner}>
          <p>다가오는 면접</p>
          <div className={styles.row}>
            <div>
              <h2>
                {formatRoomDate(next.room.startsAt)}{' '}
                {formatRoomTime(next.room.startsAt)} · {next.room.job} · 면접자
              </h2>
              <p className={styles.muted}>
                {next.room.title} · 시작 15분 전부터 입장할 수 있어요.
              </p>
            </div>
            <Link className={button()} to={myPagePaths.schedule}>
              예약 캘린더 보기
            </Link>
          </div>
        </article>
      )}
      <div className={styles.row}>
        <h2>지난 면접</h2>
        <PeriodSelect months={months} onChange={setMonths} />
      </div>
      {!filtered.length && (
        <p className={styles.notice}>
          {records.length
            ? '선택한 기간에 면접 기록이 없어요.'
            : '아직 면접 기록이 없어요.'}
        </p>
      )}
      {Array.from(groups, ([month, rooms]) => (
        <section className={styles.stack} key={month}>
          <p className={styles.muted}>
            {month} · {rooms.length}개
          </p>
          {rooms.map((room) => {
            const review = sampleReview(room, now);
            return (
              <Link
                className={styles.linkCard}
                to={myPagePaths.record(room.id)}
                key={room.id}
              >
                <div className={styles.row}>
                  <strong>
                    {formatRoomDate(room.startsAt)}{' '}
                    {formatRoomTime(room.startsAt)}
                  </strong>
                  <span>{room.job} · 면접자 ›</span>
                </div>
                <p className={styles.muted}>
                  {room.title}
                  {email && hasRecording(email, room) ? ' · 녹음 있음' : ''}
                </p>
                <div className={styles.tags}>
                  {review ? (
                    review.keywords.map((keyword) => (
                      <Tag
                        key={keyword.label}
                        tone={keyword.positive ? 'green' : 'red'}
                      >
                        {keyword.label}
                      </Tag>
                    ))
                  ) : (
                    <Tag tone='gray'>피드백 기다리는 중</Tag>
                  )}
                </div>
              </Link>
            );
          })}
        </section>
      ))}
    </section>
  );
}

export function RecordDetailPage() {
  const { recordId } = useParams();
  if (!localReview)
    return (
      <section className={styles.panel}>
        <Link to={myPagePaths.records}>‹ 면접 기록</Link>
        <MemberResult id={recordId ?? ''} />
      </section>
    );
  return <LocalRecordDetail />;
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
        <ResultQuestions questionGroups={receivedReviewData.questionGroups} />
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
                variant='text'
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
        <div className={styles.row}>
          <span>녹음</span>
          <strong>{recording ? '있음' : '없음'}</strong>
        </div>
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
