import { Link } from 'react-router';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { FullError } from '@/components/common/ErrorView';
import { myPagePaths } from '@/constants/common/paths';
import { allowScheduleExit } from '@/utils/interviewRoomMiddleware';

/** 입장이 거절되거나 자동 복구가 끝났을 때만 오류와 복구 동선을 보여 준다. */
export function WaitingRoomEntryState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <FullError
      title={
        onRetry ? '대기실 연결에 실패했어요.' : '대기실에 입장할 수 없어요.'
      }
      description={message}
    >
      <Link
        to={myPagePaths.schedule}
        onClick={allowScheduleExit}
        className={button({ variant: 'secondary', size: 'large' })}
      >
        내 예약 보기
      </Link>
      {onRetry && (
        <Button size='large' onClick={onRetry}>
          다시 연결
        </Button>
      )}
    </FullError>
  );
}
