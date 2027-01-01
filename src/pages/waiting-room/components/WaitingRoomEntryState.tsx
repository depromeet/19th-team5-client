import { Link } from 'react-router';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { GNB } from '@/components/common/GNB';
import { Toast } from '@/components/common/Toast';
import { withActions } from '@/components/common/Toast.css';
import { SpaceShell } from '@/components/space/SpaceShell';
import { gnbLabels } from '@/constants/common/gnbLabels';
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
    <SpaceShell
      header={<GNB variant='waiting' labels={gnbLabels.waiting} />}
      scene={null}
    >
      <Toast className={withActions}>
        <span role='status'>{message}</span>
        <Link
          to={myPagePaths.schedule}
          onClick={allowScheduleExit}
          className={button({ variant: 'secondary', size: 'small' })}
        >
          내 예약으로 나가기
        </Link>
        {onRetry && (
          <Button variant='secondary' size='small' onClick={onRetry}>
            다시 연결
          </Button>
        )}
      </Toast>
    </SpaceShell>
  );
}
