import { isRouteErrorResponse, useRouteError } from 'react-router';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { IconMoingLogo } from '@/assets/icons';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { Glyph } from '@/components/common/Glyph';
import * as layout from '@/components/common/PageBoundary.css';
import * as styles from './ErrorPage.css';

const messages = {
  404: ['페이지를 찾을 수 없어요', '주소가 정확한지 다시 확인해 주세요.'],
  403: ['접근할 수 없는 페이지예요', '이 페이지를 볼 수 있는 권한이 없어요.'],
  service: ['일시적인 오류가 발생했어요', '잠시 후 다시 시도해 주세요.'],
};

export function RouteErrorPage() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error)
    ? error.status
    : getApiErrorInfo(error).status;
  return (
    <ErrorPage reason={status === 403 || status === 404 ? status : 'service'} />
  );
}

export function ErrorPage({ reason }: { reason: keyof typeof messages }) {
  const [title, description] = messages[reason];
  return (
    <div className={styles.page}>
      <a className={styles.logo} href='/' aria-label='모잉 홈'>
        <IconMoingLogo aria-hidden='true' />
      </a>
      <main className={layout.content}>
        <section className={layout.card} role='alert'>
          {reason === 'service' ? (
            <Glyph name='insufficientEvidence' color='violet' tile />
          ) : (
            <strong className={styles.code}>{reason}</strong>
          )}
          <h1 className={layout.title}>{title}</h1>
          <p className={layout.description}>{description}</p>
          {reason === 'service' ? (
            <Button size='large' onClick={() => window.location.reload()}>
              다시 시도
            </Button>
          ) : (
            <a
              href='/'
              className={[button({ size: 'large' }), styles.home].join(' ')}
            >
              홈으로 가기
            </a>
          )}
        </section>
      </main>
    </div>
  );
}
