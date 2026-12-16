import {
  IconChevronLeftLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import * as pageStyles from '../HomePage.css';
import * as styles from './InterviewFeatures.css';

const slides = [
  {
    label: '녹음',
    title: '답변을 그대로 녹음해요',
    description:
      '말하는 동안 내 답변을 녹음할 수 있어요.\n면접 후 내 답변을 다시 들어보며, 면접을 준비해요.',
    image: 'recording',
    alt: '면접 질문에 답하며 1분 24초 동안 음성을 녹음 중인 화면 예시',
  },
  {
    label: '기록',
    title: '질문의도를 파악해요',
    description:
      '면접관이 왜 물었는지, 어떤 순서로 답하면\n좋은지를 확인하며 내 답변을 비교해요.',
    image: 'questionIntent',
    alt: '질문 의도와 모범 답변 방향을 읽고 내 녹음을 다시 듣는 화면 예시',
  },
  {
    label: '피드백',
    title: '점수 말고 키워드로 복기해요',
    description:
      '면접관이 고른 키워드와 한 줄 평으로\n잘한 점과 아쉬운 점을 가볍게 확인해요.',
    image: 'feedback',
    alt: '답변의 좋았던 점과 아쉬운 점을 키워드와 한 줄 평으로 정리한 면접 결과 예시',
  },
];

export function InterviewFeatures() {
  const [index, setIndex] = useState(0);
  const slide = slides[index];

  function changeSlide(delta: number) {
    setIndex((current) => (current + delta + slides.length) % slides.length);
  }

  return (
    <section className={styles.feature} aria-label='면접 기록 미리보기'>
      <div className={styles.featureGrid}>
        <img
          className={pageStyles.fluidImage}
          src={`/images/landing/${slide.image}.webp`}
          width={600}
          height={340}
          loading='lazy'
          alt={slide.alt}
        />
        <div>
          <div aria-live='polite' aria-atomic='true'>
            <p className={styles.indexLabel}>
              0{index + 1} {slide.label}
            </p>
            <h2 className={pageStyles.title}>{slide.title}</h2>
            <p className={styles.featureDescription}>{slide.description}</p>
          </div>
          <div className={styles.controls}>
            <button
              type='button'
              className={styles.arrow}
              onClick={() => changeSlide(-1)}
              aria-label='이전 기능'
            >
              <IconChevronLeftLine size={16} aria-hidden='true' />
            </button>
            <button
              type='button'
              className={styles.arrow}
              onClick={() => changeSlide(1)}
              aria-label='다음 기능'
            >
              <IconChevronRightLine size={16} aria-hidden='true' />
            </button>
            <div className={styles.dots} aria-hidden='true'>
              {slides.map((item, i) => (
                <span
                  key={item.label}
                  className={styles.dot}
                  data-active={i === index}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
