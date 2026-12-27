import {
  IconChevronDownLine,
  IconChevronLeftLine,
} from '@karrotmarket/react-monochrome-icon';
import { type CSSProperties, type ReactNode, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Avatar } from '@/components/common/Avatar';
import { Glyph } from '@/components/common/Glyph';
import { Tabs } from '@/components/common/Tabs';
import { Tag } from '@/components/common/Tag';
import { myPagePaths } from '@/constants/common/paths';
import { useTabNavigation } from '@/hooks/common/useTabNavigation';
import { KeywordList } from '@/pages/received-review/components/ResultKeywords';
import * as result from '@/pages/received-review/ReceivedReviewPage.css';
import type { ReceivedKeyword } from '@/types/review';
import { formatRoomTime, recordDate } from '@/utils/reservation';
import * as styles from '../MyPage.css';
import { QuestionAnswer } from './QuestionAnswer';
import * as s from './RecordDetail.css';

type Question = {
  id?: string;
  question: string;
  intent?: string;
  answerGuide?: string | null;
};
type Interviewer = {
  id: number;
  label: string;
  imageUrl?: string;
  comment?: string;
  questions: Question[];
  keywords: Omit<ReceivedKeyword, 'count'>[];
};
function clock(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ':' +
    String(Math.floor(seconds % 60)).padStart(2, '0')
  );
}
function SamplePlayer() {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  return (
    <div className={s.player}>
      <strong>내 답변 재생</strong>
      <audio
        ref={ref}
        className={s.audio}
        aria-label='답변 녹음 예시'
        src='/audio/my-page/sample-answer.wav'
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      >
        <track
          kind='captions'
          src='/audio/my-page/sample-answer.vtt'
          srcLang='en'
          label='English'
        />
      </audio>
      {failed ? (
        <p role='alert'>녹음을 재생할 수 없어요.</p>
      ) : (
        <div className={s.controls}>
          <button
            type='button'
            disabled={!duration}
            aria-label={playing ? '일시 정지' : '답변 재생'}
            onClick={() => {
              const audio = ref.current;
              if (!audio) return;
              if (playing) audio.pause();
              else void audio.play().catch(() => setFailed(true));
            }}
          >
            {playing ? 'Ⅱ' : '▶'}
          </button>
          <input
            aria-label='답변 재생 위치'
            type='range'
            style={
              {
                '--played': `${duration ? (100 * time) / duration : 0}%`,
              } as CSSProperties
            }
            min={0}
            max={duration}
            step={0.01}
            value={time}
            onChange={(e) => {
              if (ref.current)
                ref.current.currentTime = e.currentTarget.valueAsNumber;
            }}
          />
          <span>
            {clock(time)} / {clock(duration)}
          </span>
        </div>
      )}
    </div>
  );
}

export function RecordDetail({
  title,
  start,
  durationMinutes,
  interviewers,
  questions = [],
  recording,
  children,
  pending,
}: {
  title: string;
  start: number;
  durationMinutes: number;
  interviewers: Interviewer[];
  questions?: Question[];
  recording?: boolean;
  children?: ReactNode;
  pending?: boolean;
}) {
  const [selected, select] = useState(0);
  const index = interviewers[selected] ? selected : 0;
  const active = interviewers[index];
  const getTabProps = useTabNavigation(interviewers.length, (next) => {
    select(next);
    setExpanded(true);
    setCurrent(0);
  });
  const tabs = !pending && interviewers.length > 1;
  const day = recordDate(start);
  const items = active?.questions.length ? active.questions : questions;
  const hasDetails = ({ intent, answerGuide }: Question) =>
    Boolean(intent?.trim() || answerGuide?.trim() || recording);
  const [expanded, setExpanded] = useState(true);
  const [current, setCurrent] = useState(0);
  return (
    <div className={styles.detailSplit}>
      <section className={styles.panel}>
        <h1 className={s.title}>
          <Link to={myPagePaths.records} aria-label='‹ 면접 기록'>
            <IconChevronLeftLine size={24} aria-hidden />
          </Link>
          {day.slice(5)} 면접 상세 기록
        </h1>
        {tabs && (
          <Tabs size='medium' aria-label='면접관별 피드백'>
            {interviewers.map(({ id }, i) => (
              <Tabs.Item
                key={id}
                id={`review-tab-${i}`}
                aria-controls='review-panel'
                {...getTabProps(i, index === i)}
              >
                면접관 {String.fromCharCode(65 + i)}
              </Tabs.Item>
            ))}
          </Tabs>
        )}
        <div
          className={s.content}
          id='review-panel'
          {...(tabs && {
            role: 'tabpanel',
            'aria-labelledby': `review-tab-${index}`,
          })}
          key={index}
        >
          <section className={styles.stack}>
            <h2>받은 피드백</h2>
            {pending ? (
              <div className={styles.empty}>
                <Glyph name='chat' />
                피드백을 기다리는 중이에요.
              </div>
            ) : (
              <>
                {active && (
                  <div className={s.author}>
                    <Avatar className={s.avatar} imageUrl={active.imageUrl} />
                    <strong>{active.label}</strong>
                  </div>
                )}
                <KeywordList keywords={active?.keywords ?? []} />
              </>
            )}
          </section>
          {!pending && (
            <section className={s.comments}>
              <h2>한 줄 평</h2>
              {active?.comment ? (
                <p className={s.comment}>{active.comment}</p>
              ) : (
                <p className={styles.muted}>아직 받은 한 줄 평이 없어요.</p>
              )}
            </section>
          )}
          {!pending && (
            <section className={styles.stack}>
              <h2>내가 받은 질문</h2>
              {!items.length ? (
                <p className={styles.muted}>표시할 질문이 없어요.</p>
              ) : !items.some(hasDetails) ? (
                <ol className={result.questionList}>
                  {items.map((q, i) => (
                    <li key={q.id ?? i} className={result.questionItem}>
                      Q{i + 1}. {q.question}
                    </li>
                  ))}
                </ol>
              ) : (
                <details
                  className={result.group}
                  open={expanded}
                  onToggle={(e) => setExpanded(e.currentTarget.open)}
                >
                  <summary className={result.summary}>
                    <Tag className={result.groupTag}>
                      {active?.questions.length ? active.label : '전체 질문'}
                    </Tag>
                    <IconChevronDownLine size={18} aria-hidden />
                  </summary>
                  {items.map((q, i) =>
                    hasDetails(q) ? (
                      <details
                        key={q.id ?? i}
                        className={s.item}
                        open={current === i}
                        onToggle={(e) => {
                          if (e.currentTarget.open) setCurrent(i);
                          else
                            setCurrent((value) => (value === i ? -1 : value));
                        }}
                      >
                        <summary className={result.questionSummary}>
                          <IconChevronDownLine size={16} aria-hidden />Q{i + 1}.{' '}
                          {q.question}
                        </summary>
                        <div className={s.body}>
                          <QuestionAnswer
                            intent={q.intent ?? ''}
                            answerGuide={q.answerGuide}
                          />
                          {recording && expanded && current === i && (
                            <SamplePlayer />
                          )}
                        </div>
                      </details>
                    ) : (
                      <p key={q.id ?? i} className={result.questionItem}>
                        Q{i + 1}. {q.question}
                      </p>
                    ),
                  )}
                </details>
              )}
              {recording === false && (
                <p className={styles.muted}>저장된 녹음이 없어요.</p>
              )}
              {children}
            </section>
          )}
        </div>
      </section>
      <aside className={styles.aside}>
        <div className={s.heading}>
          <strong>면접 정보</strong>
          <p className={styles.muted}>
            {pending
              ? '피드백을 기다리는 중이에요'
              : !interviewers.length
                ? '받은 피드백이 없어요'
                : '피드백 도착'}
          </p>
        </div>
        <div className={styles.row}>
          일시
          <strong>
            {day} {formatRoomTime(start)} · {durationMinutes}분
          </strong>
        </div>
        <div className={styles.row}>
          역할<strong>면접자</strong>
        </div>
        <div className={styles.row}>
          면접방<h2 className={s.room}>{title}</h2>
        </div>
        {recording !== undefined && (
          <>
            <div className={styles.row}>
              면접관<strong>{interviewers.length}명</strong>
            </div>
            <div className={styles.row}>
              녹음<strong>{recording ? '있음' : '없음'}</strong>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
