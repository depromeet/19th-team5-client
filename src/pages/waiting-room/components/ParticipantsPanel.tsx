import { useId } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { Tag } from '@/components/common/Tag';
import { largeTag } from '@/components/interview/LargeTag.css';
import { roleLabels } from '@/constants/interview/roleLabels';
import { getCharacterPortrait } from '@/constants/space/characterModels';
import type { Participant } from '@/types/waiting-room/participant';
import * as styles from './ParticipantsPanel.css';

type ParticipantsPanelProps = {
  participants: readonly Participant[];
  capacity: number | undefined;
  className?: string;
};

/** 대기실 좌측 상단 참가자 목록. 아바타 아래에 참여 역할을 표시한다. */
export function ParticipantsPanel({
  participants,
  capacity,
  className,
}: ParticipantsPanelProps) {
  const titleId = useId();

  return (
    <section
      className={[styles.participants, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
    >
      <div className={styles.participantsHeader}>
        <h2 id={titleId} className={styles.participantsTitle}>
          참가자
        </h2>
        <span className={styles.participantsCount}>
          {participants.length} / {capacity ?? '–'}
        </span>
      </div>
      <ul className={styles.participantList}>
        {participants.map(
          ({ id, nickname, role, avatar, isMe, isReady, isReconnecting }) => {
            return (
              <li key={id} className={styles.participant}>
                <Avatar
                  imageUrl={getCharacterPortrait(role, avatar)}
                  className={styles.participantIcon}
                />
                <span className={styles.participantText}>
                  <span className={styles.participantName}>
                    {isMe ? `${nickname} (나)` : nickname}
                  </span>
                  <span className={styles.participantRole}>
                    {roleLabels[role]}
                  </span>
                </span>
                {(isReconnecting || isReady !== undefined) && (
                  <Tag
                    tone={isReady && !isReconnecting ? 'green' : 'gray'}
                    className={largeTag}
                  >
                    {isReconnecting
                      ? '재접속 중'
                      : isReady
                        ? '준비 완료'
                        : '마이크 확인중'}
                  </Tag>
                )}
              </li>
            );
          },
        )}
      </ul>
    </section>
  );
}
