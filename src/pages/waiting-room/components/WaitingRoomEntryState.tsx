import { Link } from 'react-router';
import { Button } from '@/components/common/Button';
import { button } from '@/components/common/Button.css';
import { FloatingCard } from '@/components/common/FloatingCard';
import * as card from '@/components/common/FloatingCard.css';
import { GNB } from '@/components/common/GNB';
import { SpaceShell } from '@/components/space/SpaceShell';
import { gnbLabels } from '@/constants/common/gnbLabels';
import { myPagePaths } from '@/constants/common/paths';
import { allowScheduleExit } from '@/utils/interviewRoomMiddleware';
import * as styles from './WaitingRoomEntryState.css';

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
      <FloatingCard
        className={styles.card}
        aria-labelledby='waiting-room-title'
      >
        <div className={card.titleGroup}>
          <h1 id='waiting-room-title' className={card.title}>
            면접 대기실
          </h1>
          <p className={card.description} role='status'>
            {message}
          </p>
        </div>
        <FloatingCard.Footer>
          <Link
            to={myPagePaths.schedule}
            onClick={allowScheduleExit}
            className={button({ variant: 'secondary' })}
          >
            내 예약으로 나가기
          </Link>
          {onRetry && (
            <Button variant='dark' onClick={onRetry}>
              다시 연결
            </Button>
          )}
        </FloatingCard.Footer>
      </FloatingCard>
    </SpaceShell>
  );
}
