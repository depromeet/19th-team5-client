import { type ReactNode, useState } from 'react';
import { IconMoingLogo } from '@/assets/icons';
import { Button } from './Button';
import { button } from './Button.css';
import * as styles from './ErrorView.css';
import { Glyph } from './Glyph';

type Props = {
  title: string;
  description?: string;
  code?: 403 | 404;
  children?: ReactNode;
};

export function ErrorView({
  title,
  description = '잠시 후 다시 시도해 주세요.',
  code,
  children,
}: Props) {
  return (
    <div className={styles.content}>
      <section className={styles.card} role='alert'>
        {code ? (
          <strong className={styles.code}>{code}</strong>
        ) : (
          <Glyph name='insufficientEvidence' color='violet' tile />
        )}
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
        {children && <div className={styles.actions}>{children}</div>}
      </section>
    </div>
  );
}

export function FullError(props: Props) {
  return (
    <main className={styles.page}>
      <a className={styles.logo} href='/' aria-label='모잉 홈'>
        <IconMoingLogo aria-hidden='true' />
      </a>
      <ErrorView {...props} />
    </main>
  );
}

export function RouteError({ code }: { code?: number }) {
  if (code === 403 || code === 404)
    return (
      <FullError
        code={code}
        title={
          code === 404 ? '페이지를 찾을 수 없어요' : '접근할 수 없는 페이지예요'
        }
        description={
          code === 404
            ? '주소가 정확한지 다시 확인해 주세요.'
            : '이 페이지를 볼 수 있는 권한이 없어요.'
        }
      >
        <a
          href='/'
          className={[button({ size: 'large' }), styles.home].join(' ')}
        >
          홈으로 가기
        </a>
      </FullError>
    );
  return (
    <FullError title='일시적인 오류가 발생했어요'>
      <Button size='large' onClick={() => window.location.reload()}>
        다시 시도
      </Button>
    </FullError>
  );
}

export function RetryButton({
  retry,
  disabled,
  small,
}: {
  retry: () => Promise<unknown>;
  disabled?: boolean;
  small?: boolean;
}) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      size={small ? 'small' : 'large'}
      disabled={pending || disabled}
      onClick={async () => {
        setPending(true);
        try {
          await retry();
        } finally {
          setPending(false);
        }
      }}
    >
      다시 시도
    </Button>
  );
}
