import { IconPaperclipLine } from '@karrotmarket/react-monochrome-icon';
import { type ReactNode, useId, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Tabs } from '@/components/common/Tabs';
import type { Candidate } from '@/types/question-sheet/candidate';
import { isPortfolioLinkAvailable } from '@/utils/portfolioLink';
import { CandidateAvatar } from './CandidateAvatar';
import { PortfolioPreview } from './PortfolioPreview';
import * as styles from './ResumePanel.css';

type ResumePanelProps = {
  candidate: Candidate;
  /** 프로필 오른쪽에 붙는 안내. 예) 면접관에게 공유됨 · 읽기 전용 */
  badge?: ReactNode;
  className?: string;
  variant?: 'default' | 'interviewee' | 'interviewer';
  footer?: ReactNode;
  onTabChange?: (history: boolean) => void;
};

/**
 * 면접자 서류. 면접관의 질문지와 면접자의 내 자소서가 함께 쓴다.
 * 이력·포트폴리오 탭은 서버에서 받은 서류처럼 이력·포트폴리오가 있을 때만 열고, 없으면 자리만 둔다.
 */
export function ResumePanel({
  candidate,
  badge,
  className,
  variant = 'default',
  footer,
  onTabChange,
}: ResumePanelProps) {
  const id = useId();
  const coverLetterTabId = `${id}-cover-letter`;
  const historyTabId = `${id}-history`;
  const panelId = `${id}-panel`;
  const canViewHistory =
    variant === 'interviewer' ||
    candidate.experiences !== undefined ||
    candidate.portfolios !== undefined;
  const [tab, setTab] = useState<'cover-letter' | 'history'>('cover-letter');
  const isHistory = canViewHistory && tab === 'history';
  const hasHistoryContent = !!(
    candidate.experiences?.length || candidate.portfolios?.length
  );
  const empty = isHistory ? !hasHistoryContent : !candidate.resume.length;

  return (
    <section
      className={[styles.panel, className].filter(Boolean).join(' ')}
      data-variant={variant}
      aria-label={`${candidate.label} 서류`}
    >
      <Tabs className={styles.tabs} aria-label='서류 종류'>
        <Tabs.Item
          id={coverLetterTabId}
          className={styles.tab}
          selected={!isHistory}
          aria-controls={panelId}
          onClick={() => {
            setTab('cover-letter');
            onTabChange?.(false);
          }}
        >
          자기소개서
        </Tabs.Item>
        <Tabs.Item
          id={historyTabId}
          className={styles.tab}
          selected={isHistory}
          disabled={!canViewHistory}
          aria-controls={canViewHistory ? panelId : undefined}
          onClick={() => {
            setTab('history');
            onTabChange?.(true);
          }}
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
          <CandidateAvatar avatar={candidate.avatar} />
          <div className={styles.profileText}>
            <p className={styles.name}>{candidate.label}</p>
            <p className={styles.summary}>{candidate.summary}</p>
          </div>
          {badge}
        </div>
        <hr className={styles.divider} />
        <div className={styles.content}>
          {empty ? (
            <div className={styles.empty}>
              {(isHistory || variant === 'interviewer') && (
                <span className={styles.emptyIcon} aria-hidden='true'>
                  <IconPaperclipLine size={24} />
                </span>
              )}
              {variant === 'interviewee' ? (
                <strong>
                  {isHistory
                    ? '등록한 이력 · 포트폴리오가 없어요'
                    : '등록한 자기소개서가 없어요'}
                </strong>
              ) : (
                <>
                  <strong>
                    {candidate.label}님이{' '}
                    {isHistory ? '이력서, 포트폴리오를' : '자기소개서를'}{' '}
                    등록하지 않았어요
                  </strong>
                  <p>
                    {candidate.resume.length
                      ? '자소서를 바탕으로 질문을 작성해주세요.'
                      : hasHistoryContent
                        ? '이력 · 포트폴리오를 바탕으로 질문을 작성해주세요.'
                        : '공통 질문 위주로 준비해주세요.'}
                  </p>
                </>
              )}
            </div>
          ) : isHistory ? (
            <History candidate={candidate} preview={variant !== 'default'} />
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
      </div>
      {!empty && footer}
    </section>
  );
}

function History({
  candidate,
  preview,
}: {
  candidate: Candidate;
  preview: boolean;
}) {
  const experiences = candidate.experiences ?? [];
  // 타인의 서류에는 파일 ID가 없다. 같은 이름의 파일을 구분하고 갱신된 임시 주소를 사용한다.
  const portfolios = (candidate.portfolios ?? []).map((file, index) => ({
    file,
    key:
      'memberFileId' in file
        ? String(file.memberFileId)
        : `${index}:${file.fileName}`,
  }));
  const [openedKey, setOpenedKey] = useState<string>();
  const openedFile = portfolios.find(({ key }) => key === openedKey)?.file;
  return (
    <div className={styles.answers}>
      <section className={styles.answer}>
        <h3 className={styles.answerQuestion}>
          경험 · 경력 <span>{experiences.length}</span>
        </h3>
        {experiences.length === 0 ? (
          <p className={styles.answerText}>등록한 이력이 없어요</p>
        ) : (
          <ul className={styles.list}>
            {experiences.map((experience) => (
              <li
                key={JSON.stringify(experience)}
                className={styles.experience}
              >
                <strong className={styles.answerText}>
                  {experience.title}
                </strong>
                <p className={styles.summary}>
                  {experience.role} · {experience.startMonth} ~{' '}
                  {experience.endMonth ?? '현재'}
                </p>
                <p className={styles.answerText}>{experience.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={styles.answer}>
        <h3 className={styles.answerQuestion}>
          포트폴리오 · 첨부파일 <span>{portfolios.length}</span>
        </h3>
        {portfolios.length === 0 ? (
          <p className={styles.answerText}>등록한 포트폴리오가 없어요</p>
        ) : (
          <ul className={styles.list}>
            {portfolios.map(({ file, key }) => (
              <li key={key} className={styles.portfolio}>
                {preview ? (
                  <>
                    <span className={styles.pdf}>PDF</span>
                    <strong>{file.fileName}</strong>
                    <Button
                      variant='secondary'
                      size='small'
                      onClick={() => setOpenedKey(key)}
                    >
                      열어보기
                    </Button>
                  </>
                ) : 'downloadUrl' in file && isPortfolioLinkAvailable(file) ? (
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
      {preview && portfolios.length > 0 && (
        <p className={styles.summary}>
          파일은 이 화면에서 보기만 할 수 있어요.
        </p>
      )}
      {openedFile && (
        <PortfolioPreview
          file={openedFile}
          candidateLabel={candidate.label}
          onClose={() => setOpenedKey(undefined)}
        />
      )}
    </div>
  );
}
