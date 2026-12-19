import { Tabs } from '@/components/common/Tabs';
import { useTabNavigation } from '@/hooks/common/useTabNavigation';
import type { FeedbackCandidate } from '@/types/review';
import * as styles from '../FeedbackPage.css';

export function FeedbackCandidateTabs({
  candidates,
  activeId,
  panelId,
  onSelect,
}: {
  candidates: FeedbackCandidate[];
  activeId: string;
  panelId: string;
  onSelect: (id: string) => void;
}) {
  const getTabProps = useTabNavigation(candidates.length, (index) =>
    onSelect(candidates[index].id),
  );

  return (
    <Tabs className={styles.tabs} aria-label='평가할 면접자'>
      {candidates.map((candidate, index) => (
        <Tabs.Item
          key={candidate.id}
          id={`${panelId}-tab-${index}`}
          aria-controls={panelId}
          {...getTabProps(index, activeId === candidate.id)}
        >
          {candidate.label}
        </Tabs.Item>
      ))}
    </Tabs>
  );
}
