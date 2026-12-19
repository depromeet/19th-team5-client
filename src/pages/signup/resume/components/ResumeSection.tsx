import type { ReactNode } from 'react';

import * as s from '../ResumeEditorPage.css';

export function ResumeSection({
  title,
  count,

  children,
}: {
  title: string;
  count: string;

  children: ReactNode;
}) {
  return (
    <section className={s.section}>
      <div className={s.sectionTitle}>
        <h2>{title}</h2>
        <span className={s.number}>{count}</span>
      </div>
      {children}
    </section>
  );
}
