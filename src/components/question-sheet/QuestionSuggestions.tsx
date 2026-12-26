import { useState } from 'react';
import { Button } from '@/components/common/Button';
import * as styles from './QuestionSuggestions.css';

const suggestions = {
  resume: [
    [
      {
        label: 'Q1 프로젝트 검증',
        text: '프로젝트 결과 중 의외였던 발견은 무엇이었나요?',
      },
      {
        label: 'Q2 협업 경험',
        text: '개발자를 설득할 때 숫자 말고 어떤 근거를 썼나요?',
      },
    ],
    [
      {
        label: 'Q1 문제 해결',
        text: '예상과 다른 결과가 나왔을 때 어떻게 대처했나요?',
      },
      {
        label: 'Q2 의사소통',
        text: '의견이 달랐던 팀원과 합의한 과정을 설명해주세요.',
      },
    ],
  ],
  history: [
    [
      {
        label: '경험 · 경력',
        text: '프로젝트에서 개선이 필요한 지점을 어떻게 찾았나요?',
      },
      {
        label: '포트폴리오',
        text: '프로젝트에서 본인이 맡은 역할과 결정은 무엇이었나요?',
      },
    ],
    [
      {
        label: '경험 · 경력',
        text: '경험을 통해 가장 크게 성장한 부분은 무엇인가요?',
      },
      {
        label: '포트폴리오',
        text: '다시 진행한다면 어떤 부분을 바꾸고 싶나요?',
      },
    ],
  ],
} as const;

function pickPair(previous: number[] = []) {
  const pairs = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ].filter((pair) => pair.join() !== previous.join());
  return pairs[Math.floor(Math.random() * pairs.length)];
}

/** 로컬 질문 예시. 선택한 질문은 기존 질문 편집기에 넣는다. */
export function QuestionSuggestions({
  history,
  disabled,
  onAdopt,
  randomize = false,
}: {
  history: boolean;
  randomize?: boolean;
  disabled: boolean;
  onAdopt: (text: string) => void;
}) {
  const [version, setVersion] = useState(0);
  const [order, setOrder] = useState(() => (randomize ? pickPair() : [0, 1]));
  const pool = suggestions[history ? 'history' : 'resume'];
  const items = randomize
    ? order.map((index) => pool.flat()[index])
    : pool[version % 2];
  return (
    <aside className={styles.box} aria-label='추천 질문'>
      <div className={styles.header}>
        <strong>이런 질문은 어때요?</strong>
        <button
          type='button'
          className={styles.refresh}
          onClick={() => {
            if (randomize) setOrder((previous) => pickPair(previous));
            else setVersion((value) => value + 1);
          }}
        >
          새로고침
        </button>
      </div>
      {items.map(({ label, text }) => (
        <div className={styles.item} key={text}>
          <div className={styles.copy}>
            <span className={styles.tag}>{label}</span>
            <p>{text}</p>
          </div>
          <Button
            variant='secondary'
            className={styles.adopt}
            disabled={disabled}
            onClick={() => onAdopt(text)}
          >
            질문 채택
          </Button>
        </div>
      ))}
    </aside>
  );
}
