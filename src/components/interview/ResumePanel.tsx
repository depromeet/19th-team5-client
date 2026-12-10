import { type ReactNode, useId, useState } from 'react';
import { Tabs } from '@/components/common/Tabs';
import type { Candidate } from '@/types/question-sheet/candidate';
import { AvatarPortrait } from './AvatarPortrait';
import * as styles from './ResumePanel.css';

type ResumePanelProps = {
  candidate: Candidate;
  /** 프로필 오른쪽에 붙는 안내. 예) 면접관에게 공유됨 · 읽기 전용 */
  badge?: ReactNode;
  className?: string;
};

/**
 * 면접자 서류. 면접관의 질문지와 면접자의 내 자소서가 함께 쓴다.
 * 이력·포트폴리오 탭은 서버에서 받은 서류처럼 이력·포트폴리오가 있을 때만 열고, 없으면 자리만 둔다.
 */
export function ResumePanel({ candidate, badge, className }: ResumePanelProps) {
  const id = useId();
  const coverLetterTabId = `${id}-cover-letter`;
  const historyTabId = `${id}-history`;
  const panelId = `${id}-panel`;
  const hasHistory =
    candidate.experiences !== undefined || candidate.portfolios !== undefined;
  const [tab, setTab] = useState<'cover-letter' | 'history'>('cover-letter');
  const isHistory = hasHistory && tab === 'history';

  return (
    <section
      className={[styles.panel, className].filter(Boolean).join(' ')}
      aria-label={`${candidate.label} 서류`}
    >
      <Tabs className={styles.tabs} aria-label='서류 종류'>
        <Tabs.Item
          id={coverLetterTabId}
          className={styles.tab}
          selected={!isHistory}
          aria-controls={panelId}
          onClick={() => setTab('cover-letter')}
        >
          자기소개서
        </Tabs.Item>
        <Tabs.Item
          id={historyTabId}
          className={styles.tab}
          selected={isHistory}
          disabled={!hasHistory}
          aria-controls={hasHistory ? panelId : undefined}
          onClick={() => setTab('history')}
        >
          이력 · 포트폴리오
        </Tabs.Item>
      </Tabs>
      <div
        id={panelId}
        className={styles.paper}
        role='tabpanel'
        aria-labelledby={isHistory ? historyTabId : coverLetterTabId}
      >
        <div className={styles.profile}>
          <AvatarPortrait size='small' />
          <div className={styles.profileText}>
            <p className={styles.name}>{candidate.label}</p>
            <p className={styles.summary}>{candidate.summary}</p>
          </div>
          {badge}
        </div>
        <hr className={styles.divider} />
        {isHistory ? (
          <History candidate={candidate} />
        ) : (
          <dl className={styles.answers}>
            {candidate.resume.map(({ question, answer }, index) => (
              <div key={question ?? answer} className={styles.answer}>
                <dt className={styles.answerQuestion}>
                  {question
                    ? `Q${index + 1}. ${question}`
                    : `자기소개서 ${index + 1}`}
                </dt>
                <dd className={styles.answerText}>{answer}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function History({ candidate }: { candidate: Candidate }) {
  const experiences = candidate.experiences ?? [];
  const portfolios = candidate.portfolios ?? [];
  return (
    <div className={styles.answers}>
      <section className={styles.answer}>
        <h3 className={styles.answerQuestion}>이력</h3>
        {experiences.length === 0 ? (
          <p className={styles.answerText}>등록한 이력이 없어요</p>
        ) : (
          <ul className={styles.list}>
            {experiences.map((experience) => (
              <li key={JSON.stringify(experience)} className={styles.answer}>
                <p className={styles.answerText}>
                  <strong>{experience.title}</strong> · {experience.role}
                </p>
                <p className={styles.summary}>
                  {experience.startMonth} ~ {experience.endMonth ?? '현재'}
                </p>
                <p className={styles.answerText}>{experience.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={styles.answer}>
        <h3 className={styles.answerQuestion}>포트폴리오</h3>
        {portfolios.length === 0 ? (
          <p className={styles.answerText}>등록한 포트폴리오가 없어요</p>
        ) : (
          <ul className={styles.list}>
            {portfolios.map((file) => (
              <li key={file.fileName} className={styles.answerText}>
                {/^https:\/\//i.test(file.downloadUrl) &&
                Date.parse(file.expiresAt) > Date.now() ? (
                  <a
                    className={styles.link}
                    href={file.downloadUrl}
                    rel='noreferrer'
                    target='_blank'
                  >
                    {file.fileName}
                  </a>
                ) : (
                  // 내려받기 주소가 만료됐다. 서류를 다시 열면 새 주소를 받는다.
                  `${file.fileName} · 링크가 만료됐어요. 서류를 다시 열어 주세요`
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
