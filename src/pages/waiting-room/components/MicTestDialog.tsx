import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Pulse } from '@/components/common/Pulse';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { useNow } from '@/hooks/common/useNow';
import {
  micTestSeconds,
  useMicTestRecording,
} from '@/hooks/waiting-room/useMicTestRecording';
import type { RoomMicrophone } from '@/hooks/waiting-room/useRoomMicrophone';
import { formatTime } from '@/utils/formatTime';
import { secondsBetween } from '@/utils/time';
import { MicDeviceSelect } from './MicDeviceSelect';
import { MicPlayback } from './MicPlayback';
import * as styles from './MicTestDialog.css';
import { RecordingConsentDialog, RecordingOption } from './RecordingOption';

const captureStatus = {
  idle: '마이크 연결 대기 중',
  recording: '듣고 있어요',
  finishing: '녹음을 마무리하고 있어요',
  ready: '녹음이 끝났어요',
  error: '녹음하지 못했어요',
};

type MicTestDialogProps = {
  isOpen: boolean;
  microphone: RoomMicrophone;
  onComplete: () => void;
  isSilent?: boolean;
};

export function MicTestDialog({ isOpen, ...props }: MicTestDialogProps) {
  const [attempt, setAttempt] = useState(0);
  const [recordingSelected, setRecordingSelected] = useState(false);
  if (!isOpen) return null;

  return (
    <MicTestSession
      key={`${props.microphone.stream?.id}:${attempt}`}
      {...props}
      recordingSelected={recordingSelected}
      setRecordingSelected={setRecordingSelected}
      onRetest={() => setAttempt((previous) => previous + 1)}
    />
  );
}

function MicTestSession({
  microphone,
  onComplete,
  isSilent = false,
  recordingSelected,
  setRecordingSelected,
  onRetest,
}: Omit<MicTestDialogProps, 'isOpen'> & {
  recordingSelected: boolean;
  setRecordingSelected: (selected: boolean) => void;
  onRetest: () => void;
}) {
  const [showRecordingConsent, setShowRecordingConsent] = useState(false);
  const [reviewRequested, setReviewRequested] = useState(false);
  const { status, stream, devices, deviceId, inputLabel } = microphone;
  const isLive = status === 'live';
  const isMissing = status === 'no-device';
  const { recording, finish } = useMicTestRecording(
    isLive && (!showRecordingConsent || reviewRequested) ? stream : null,
  );
  const playback =
    reviewRequested && recording.phase === 'ready' ? recording.clip : null;
  const failed = recording.phase === 'error';
  const capturing = recording.phase === 'recording';
  const now = useNow(capturing);
  const elapsedSeconds = capturing
    ? secondsBetween(recording.startedAt, now)
    : 0;
  const canConfirm =
    isLive && (capturing || recording.phase === 'ready' || failed);

  function confirm() {
    if (playback || failed) {
      onComplete();
      return;
    }
    setReviewRequested(true);
    finish();
  }

  function selectRecording(selected: boolean) {
    setRecordingSelected(selected);
    setShowRecordingConsent(false);
  }

  return (
    <>
      <Dialog isOpen={!showRecordingConsent} className={styles.dialog}>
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
              className={playback ? styles.playbackAvatar : styles.avatar}
            />
            {playback ? (
              !showRecordingConsent && <MicPlayback clip={playback} />
            ) : (
              <>
                <p className={styles.status} aria-live='polite'>
                  <span
                    className={styles.statusDot}
                    data-on={capturing}
                    aria-hidden='true'
                  />
                  {captureStatus[recording.phase]}
                  {capturing && (
                    <span className={styles.elapsed} aria-hidden='true'>
                      {formatTime(elapsedSeconds)}
                    </span>
                  )}
                </p>
                <div className={styles.waveGroup}>
                  <div className={styles.wave}>
                    <Pulse
                      variant='waveform'
                      stream={capturing && !isSilent ? stream : null}
                    />
                  </div>
                  <p
                    className={styles.helper}
                    data-warning={isSilent || failed}
                  >
                    {failed
                      ? '다시 시도하거나 녹음 없이 대기실로 이동할 수 있어요'
                      : recording.phase === 'ready'
                        ? '확인을 눌러 녹음된 목소리를 들어보세요'
                        : isMissing
                          ? '마이크를 연결하면 자동으로 인식돼요'
                          : isSilent
                            ? '목소리가 잘 안 들려요. 마이크 연결과 소리 크기를 확인해 주세요'
                            : `최대 ${micTestSeconds}초까지 녹음돼요. 말이 끝나면 확인을 눌러 주세요`}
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
          {(playback || failed) && (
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
            disabled={!canConfirm}
            onClick={confirm}
          >
            {failed ? '대기실로' : isMissing ? '완료' : '확인'}
          </Button>
        </Dialog.Footer>
      </Dialog>
      <RecordingConsentDialog
        isOpen={showRecordingConsent}
        onDecline={() => selectRecording(false)}
        onConfirm={() => selectRecording(true)}
      />
    </>
  );
}
