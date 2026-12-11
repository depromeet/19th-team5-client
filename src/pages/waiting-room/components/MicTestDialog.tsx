import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Pulse } from '@/components/common/Pulse';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { useNow } from '@/hooks/common/useNow';
import type { RoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';
import { formatTime } from '@/utils/formatTime';
import { secondsBetween } from '@/utils/time';
import { MicDeviceSelect } from './MicDeviceSelect';
import { MicPlayback, type MicPlaybackProps } from './MicPlayback';
import * as styles from './MicTestDialog.css';
import { RecordingConsentDialog, RecordingOption } from './RecordingOption';

type MicTestDialogProps = {
  isOpen: boolean;
  microphone: RoomMicrophone;
  onComplete: () => void;
  /** 입력·재생 화면의 표시 상태. 녹음이나 재생 처리는 이 컴포넌트에서 하지 않는다. */
  playback?: MicPlaybackProps;
  isSilent?: boolean;
  onRetest?: () => void;
};

/** 대기실 마이크 확인 UI. 기존 마이크 연결·완료 동작은 그대로 사용한다. */
export function MicTestDialog({
  isOpen,
  microphone,
  onComplete,
  playback,
  isSilent = false,
  onRetest,
}: MicTestDialogProps) {
  const [recordingSelected, setRecordingSelected] = useState(false);
  const [showRecordingConsent, setShowRecordingConsent] = useState(false);
  const { status, stream, liveSince, devices, deviceId, inputLabel } =
    microphone;
  const isLive = status === 'live';
  const isMissing = status === 'no-device';
  const now = useNow(isOpen && isLive);
  const elapsedSeconds =
    liveSince === null ? 0 : secondsBetween(liveSince, now);

  function selectRecording(selected: boolean) {
    setRecordingSelected(selected);
    setShowRecordingConsent(false);
  }

  return (
    <>
      <Dialog
        isOpen={isOpen && !showRecordingConsent}
        className={styles.dialog}
      >
        <Dialog.Header className={styles.centeredText}>
          {playback ? '목소리, 잘 들리나요?' : '아-아, 마이크 테스트'}
        </Dialog.Header>
        <Dialog.Description className={styles.centeredText}>
          {playback
            ? '녹음된 목소리를 들어보고 확인해요.'
            : '“안녕하세요, 잘 부탁드립니다”라고 말해 보세요.'}
        </Dialog.Description>
        <Dialog.Body className={styles.body}>
          <div className={styles.micBox} data-missing={isMissing}>
            <AvatarPortrait
              size='stage'
              className={
                playback && playback.state !== 'ready'
                  ? styles.playbackAvatar
                  : playback
                    ? styles.idleAvatar
                    : styles.avatar
              }
            />
            {playback ? (
              <MicPlayback {...playback} />
            ) : (
              <>
                <p className={styles.status} aria-live='polite'>
                  <span
                    className={styles.statusDot}
                    data-on={isLive}
                    aria-hidden='true'
                  />
                  {isLive ? '듣고 있어요' : '마이크 연결 대기 중'}
                  {isLive && (
                    <span className={styles.elapsed} aria-hidden='true'>
                      {formatTime(elapsedSeconds)}
                    </span>
                  )}
                </p>
                <div className={styles.waveGroup}>
                  <div className={styles.wave}>
                    <Pulse
                      variant='waveform'
                      stream={isSilent ? null : stream}
                    />
                  </div>
                  <p className={styles.helper} data-warning={isSilent}>
                    {isMissing
                      ? '마이크를 연결하면 자동으로 인식돼요'
                      : isSilent
                        ? '목소리가 잘 안 들려요. 마이크 연결과 소리 크기를 확인해 주세요'
                        : '말이 끝나면 내 목소리를 들어볼 수 있어요'}
                  </p>
                </div>
              </>
            )}
          </div>
          <MicDeviceSelect
            devices={devices}
            selectedId={deviceId}
            inputLabel={inputLabel}
            isMissing={isMissing}
            onSelect={microphone.selectDevice}
            onRetry={microphone.retry}
          />
          <RecordingOption
            checked={recordingSelected}
            onChange={(selected) => {
              if (selected) setShowRecordingConsent(true);
              else setRecordingSelected(false);
            }}
          />
        </Dialog.Body>
        <Dialog.Footer>
          {playback && (
            <Button
              variant='secondary'
              size='large'
              display='block'
              onClick={onRetest}
            >
              다시 하기
            </Button>
          )}
          <Button
            variant='dark'
            size='large'
            display='block'
            disabled={!isLive}
            onClick={onComplete}
          >
            {playback ? '확인' : '완료'}
          </Button>
        </Dialog.Footer>
      </Dialog>
      <RecordingConsentDialog
        isOpen={isOpen && showRecordingConsent}
        onDecline={() => selectRecording(false)}
        onConfirm={() => selectRecording(true)}
      />
    </>
  );
}
