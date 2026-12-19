import {
  IconChevronLeftLine,
  IconChevronRightLine,
} from '@karrotmarket/react-monochrome-icon';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/common/IconButton';
import { Tag } from '@/components/common/Tag';
import type { QuestionCard } from '@/types/interview-room/question';
import * as styles from './QuestionPanel.css';

type QuestionPanelProps = {
  question: QuestionCard;
  /** 바로 편집할 수 있는 경우 질문 본문 대신 표시한다. */
  editor?: ReactNode;
  /** 지금 질문의 순서. 1부터 센다. */
  number: number;
  total: number;
  listLabel?: string;
  /** 의도 앞에 "의도 ·"를 붙인다. 면접관이 직접 쓴 2부 질문에 쓴다. */
  labelIntent?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
};

/** 질문 카드 왼쪽. 질문과 의도를 보여주고, 같은 부의 다른 질문으로 넘긴다. */
export function QuestionPanel({
  question,
  editor,
  number,
  total,
  listLabel,
  labelIntent = false,
  onPrevious,
  onNext,
}: QuestionPanelProps) {
  return (
    <>
      <div className={styles.navigation}>
        <div className={styles.meta}>
          <Tag tone='gray'>{question.category}</Tag>
          <span>
            {listLabel && `${listLabel} `}
            {number} / {total}
          </span>
        </div>
        <div className={styles.controls}>
          <span className={styles.controlsLabel}>다른 질문</span>
          <IconButton
            variant='filled'
            aria-label='이전 질문'
            disabled={!onPrevious}
            onClick={onPrevious}
          >
            <IconChevronLeftLine size={20} aria-hidden='true' />
          </IconButton>
          <IconButton
            variant='filled'
            aria-label='다음 질문'
            disabled={!onNext}
            onClick={onNext}
          >
            <IconChevronRightLine size={20} aria-hidden='true' />
          </IconButton>
        </div>
      </div>
      {editor ?? <h2 className={styles.question}>{question.text}</h2>}
      <p className={styles.intent}>
        {labelIntent && '의도 · '}
        {question.intent}
      </p>
    </>
  );
}
