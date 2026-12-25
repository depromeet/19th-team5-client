import {
  IconMicrophoneFill,
  IconMicrophoneSlashFill,
} from '@karrotmarket/react-monochrome-icon';
import { useEffect, useId, useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { roleLabels } from '@/constants/interview/roleLabels';
import type { Participant } from '@/types/waiting-room/participant';
import * as styles from './LiveParticipantsPanel.css';

export type LiveParticipant = Pick<
  Participant,
  'id' | 'nickname' | 'role' | 'avatar' | 'isMe'
> & {
  stream?: MediaStream | null;
  isReconnecting: boolean;
  /** 마이크를 껐거나 음성에 참여하지 않았는지. 다른 사람은 음소거를 알린 경우만 꺼진 것으로 본다. */
  isMuted: boolean | null;
};

type LiveParticipantsPanelProps = {
  participants: readonly LiveParticipant[];
  /** 면접실 정원(면접자와 면접관 자리 수) */
  capacity: number | undefined;
  className?: string;
};

function ParticipantMic({
  muted,
  stream,
}: {
  muted: boolean | null;
  stream?: MediaStream | null;
}) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!stream?.getAudioTracks().length || muted) return;
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const interval = window.setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      setSpeaking(samples.some((value) => Math.abs(value) > 0.02));
    }, 150);
    return () => {
      window.clearInterval(interval);
      source.disconnect();
      void context.close();
    };
  }, [stream, muted]);
  const active = !muted && !!stream && speaking;
  if (muted === null && !active) return null;
  const Icon = muted ? IconMicrophoneSlashFill : IconMicrophoneFill;
  return (
    <Icon
      className={styles.mic}
      data-speaking={active}
      size={20}
      role='img'
      aria-label={muted ? '마이크 꺼짐' : active ? '말하는 중' : '마이크 켜짐'}
    />
  );
}

/**
 * 참가자 얼굴. Figma(면접자 UT 수정안)처럼 면접관은 면접관 캐릭터 얼굴로, 면접자는 고른 아바타 얼굴로 보여준다.
 * 면접관 캐릭터 얼굴은 예약의 역할 선택 화면에서 면접관을 나타내는 이미지와 같다.
 */
function portraitUrl({
  role,
  avatar,
}: Pick<LiveParticipant, 'role' | 'avatar'>) {
  return role === 'interviewer'
    ? '/images/kimDaeriProfile.png'
    : `/images/signup/${avatar}Profile.png`;
}

/** 면접자 면접방 왼쪽 위 참가자 목록. 아바타, 닉네임, 역할과 마이크 켜짐·꺼짐을 보여준다. */
export function LiveParticipantsPanel({
  participants,
  capacity,
  className,
}: LiveParticipantsPanelProps) {
  const titleId = useId();
  return (
    <section
      className={[styles.panel, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          참가자
        </h2>
        <span className={styles.count}>
          {participants.length} / {capacity ?? '–'}
        </span>
      </div>
      <ul className={styles.list}>
        {participants.map(
          ({
            id,
            nickname,
            role,
            avatar,
            isMe,
            isReconnecting,
            isMuted,
            stream,
          }) => {
            return (
              <li key={id} className={styles.participant}>
                <Avatar
                  className={styles.avatar}
                  imageUrl={portraitUrl({ role, avatar })}
                />
                <span className={styles.text}>
                  <span className={styles.name}>
                    {isMe ? `${nickname} (나)` : nickname}
                  </span>
                  <span className={styles.role}>
                    {roleLabels[role]}
                    {isReconnecting && ' · 재접속 중'}
                  </span>
                </span>
                <ParticipantMic
                  key={stream?.id}
                  muted={isMuted}
                  stream={stream}
                />
              </li>
            );
          },
        )}
      </ul>
    </section>
  );
}
