import { type ReactNode, useId, useState } from 'react';
import { Tabs } from '@/components/common/Tabs';
import { useTabNavigation } from '@/hooks/common/useTabNavigation';
import * as styles from './LandingTabs.css';

type LandingTabsProps = {
  label: string;
  items: { label: string; content: ReactNode }[];
};

export function LandingTabs({ label, items }: LandingTabsProps) {
  const [selected, setSelected] = useState(0);
  const getTabProps = useTabNavigation(items.length, setSelected);
  const id = useId();

  return (
    <>
      <Tabs aria-label={label} className={styles.tabs}>
        {items.map((item, index) => (
          <Tabs.Item
            key={item.label}
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            {...getTabProps(index, index === selected)}
          >
            {item.label}
          </Tabs.Item>
        ))}
      </Tabs>
      {items.map((item, index) => (
        <div
          key={item.label}
          id={`${id}-panel-${index}`}
          role='tabpanel'
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== selected}
        >
          {index === selected && item.content}
        </div>
      ))}
    </>
  );
}
