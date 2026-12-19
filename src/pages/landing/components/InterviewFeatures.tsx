import {
  IconChevronLeftLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { IconButton } from '@/components/common/IconButton';
import { ProgressStepper } from '@/components/common/ProgressStepper';
import { getAdjacentIndices } from '@/utils/getAdjacentIndices';
import * as pageStyles from '../HomePage.css';
import { useMotionTrigger } from '../useMotionTrigger';
import { FeedbackIllustration } from './FeedbackIllustration';
import * as styles from './InterviewFeatures.css';
import { QuestionIntentIllustration } from './QuestionIntentIllustration';
import { RecordingIllustration } from './RecordingIllustration';

const slides = [
  {
    label: '녹음',
    title: '답변을 그대로 녹음해요',
    description:
      '말하는 동안 내 답변을 녹음할 수 있어요.\n면접 후 내 답변을 다시 들어보며, 면접을 준비해요.',
    Illustration: RecordingIllustration,
    alt: '면접 질문에 답하며 1분 24초 동안 음성을 녹음 중인 화면 예시',
  },
  {
    label: '기록',
    title: '질문의도를 파악해요',
    description:
      '면접관이 왜 물었는지, 어떤 순서로 답하면\n좋은지를 확인하며 내 답변을 비교해요.',
    Illustration: QuestionIntentIllustration,
    alt: '질문 의도와 모범 답변 방향을 읽고 내 녹음을 다시 듣는 화면 예시',
  },
  {
    label: '피드백',
    title: '점수 말고 키워드로 복기해요',
    description:
      '면접관이 고른 키워드와 한 줄 평으로\n잘한 점과 아쉬운 점을 가볍게 확인해요.',
    Illustration: FeedbackIllustration,
    alt: '답변의 좋았던 점과 아쉬운 점을 키워드와 한 줄 평으로 정리한 면접 결과 예시',
  },
];

export function InterviewFeatures() {
  const [index, setIndex] = useState(0);
  const { previous, next } = getAdjacentIndices(index, slides.length);
  const slide = slides[index];
  const sectionRef = useMotionTrigger<HTMLElement>();

  return (
    <section
      ref={sectionRef}
      className={styles.feature}
      aria-label='면접 기록 미리보기'
    >
      <div className={styles.featureGrid}>
        <slide.Illustration label={slide.alt} />
        <div>
          <div
            className={styles.copyGrid}
            aria-live='polite'
            aria-atomic='true'
          >
            {slides.map(({ label, title, description }, i) => (
              <div
                key={label}
                className={styles.copy}
                aria-hidden={i !== index}
              >
                <p className={styles.indexLabel}>
                  0{i + 1} {label}
                </p>
                <h2 className={pageStyles.title}>{title}</h2>
                <p className={styles.featureDescription}>{description}</p>
              </div>
            ))}
          </div>
          <div className={styles.controls}>
            <IconButton
              size='large'
              className={styles.arrow}
              onClick={() => setIndex(previous)}
              aria-label='이전 기능'
            >
              <IconChevronLeftLine />
            </IconButton>
            <IconButton
              size='large'
              className={styles.arrow}
              onClick={() => setIndex(next)}
              aria-label='다음 기능'
            >
              <IconChevronRightLine />
            </IconButton>
            <ProgressStepper
              className={styles.progress}
              total={slides.length}
              current={index}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
