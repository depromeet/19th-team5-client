import { type KeyboardEvent, type ReactNode, useId, useState } from 'react';
import { Tabs } from '@/components/common/Tabs';
import * as styles from './LandingTabs.css';

type LandingTabsProps = {
  label: string;
  items: { label: string; content: ReactNode }[];
};

export function LandingTabs({ label, items }: LandingTabsProps) {
  const [selected, setSelected] = useState(0);
  const id = useId();

  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    const last = items.length - 1;
    const next = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;

    event.preventDefault();
    setSelected(next);
    event.currentTarget.querySelectorAll('button')[next].focus();
  }

  return (
    <>
      <Tabs aria-label={label} className={styles.tabs} onKeyDown={moveTab}>
        {items.map((item, index) => (
          <Tabs.Item
            key={item.label}
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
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
