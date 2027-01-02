import { type ReactNode, useId, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Checkbox } from '@/components/common/Checkbox';
import { Dialog } from '@/components/common/Dialog';
import * as styles from './PrivacyConsent.css';

type AgreementProps = {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
};

function Agreement({ checked, disabled, onChange }: AgreementProps) {
  const id = useId();
  return (
    <label htmlFor={id} className={styles.consent}>
      <Checkbox
        id={id}
        required
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      (필수) 개인정보 수집·이용에 동의해요
    </label>
  );
}

function PrivacyText({ content }: { content: string }) {
  return content.split(/\r?\n\r?\n/).map((block) => {
    const [head, rule, ...rows] = block.split(/\r?\n/);
    if (head.startsWith('|') && /^\|[\s:|-]+\|$/.test(rule)) {
      const cells = (row: string) =>
        row
          .slice(1, -1)
          .split('|')
          .map((cell) => cell.trim());
      const headers = cells(head);
      return (
        <table key={block}>
          <thead>
            <tr>
              {headers.map((label) => (
                <th key={label} scope='col'>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                {cells(row).map((cell, index) => (
                  <td key={headers[index]}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    const text = block
      .replace(/^(?:#{1,6}|>) /gm, '')
      .replace(/`([^`]+)`/g, '$1');
    const title = /^#{1,6} /.test(head) ? text.split(/\r?\n/, 1)[0] : '';
    return (
      <p key={block}>
        {title && <strong>{title}</strong>}
        {text.slice(title.length)}
      </p>
    );
  });
}

export function PrivacyConsent({
  toast,
  version,
  content,
  open,
  setOpen,
  failure,
  failed,
  onRetry,
  ...agreement
}: AgreementProps & {
  toast: ReactNode;
  version: string | undefined;
  content?: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  failure: ReactNode;
  failed: boolean;
  onRetry: () => void;
}) {
  const retry = (
    <button type='button' className={styles.details} onClick={onRetry}>
      다시 시도
    </button>
  );

  const [draftVersion, setDraftVersion] = useState<string>();
  const draftAgreed = !!version && draftVersion === version;
  return (
    <>
      <div className={styles.row}>
        <Agreement {...agreement} />
        <button
          type='button'
          aria-haspopup='dialog'
          className={styles.details}
          onClick={() => {
            setDraftVersion(agreement.checked ? version : undefined);
            setOpen(true);
          }}
        >
          보기
        </button>
        {failed && !open && retry}
      </div>
      {!open && toast}
      {open && (
        <Dialog
          isOpen
          closedby='any'
          onCancel={() => setOpen(false)}
          className={styles.dialog}
          aria-describedby={undefined}
        >
          {toast}
          <div className={styles.brand}>MOING</div>
          <Dialog.Header className={styles.heading}>
            개인정보 수집·이용 동의
          </Dialog.Header>
          <section className={styles.content} aria-label='개인정보 처리방침'>
            {failure ??
              (failed ? (
                retry
              ) : content ? (
                <PrivacyText content={content} />
              ) : (
                '처리방침을 불러오고 있어요.'
              ))}
          </section>
          <Agreement
            checked={draftAgreed}
            disabled={agreement.disabled}
            onChange={(value) => setDraftVersion(value ? version : undefined)}
          />
          <Button
            variant='dark'
            size='large'
            display='block'
            disabled={!draftAgreed || agreement.disabled}
            onClick={() => {
              agreement.onChange(true);
              setOpen(false);
            }}
          >
            확인
          </Button>
        </Dialog>
      )}
    </>
  );
}
