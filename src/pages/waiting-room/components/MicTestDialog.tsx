import { useCallback, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Pulse } from '@/components/common/Pulse';
import { AvatarPortrait } from '@/components/interview/AvatarPortrait';
import { useNow } from '@/hooks/common/useNow';
import { useMicTestRecording } from '@/hooks/waiting-room/useMicTestRecording';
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

const silenceWarningSeconds = 8;

type MicTestDialogProps = {
  isOpen: boolean;
  microphone: RoomMicrophone;
  onComplete: () => void;
  onSkip?: () => void;
  onStart?: () => void;
  showRecordingOption?: boolean;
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
  onStart,
  onSkip,
  showRecordingOption = true,
  recordingSelected,
  setRecordingSelected,
  onRetest,
}: Omit<MicTestDialogProps, 'isOpen'> & {
  recordingSelected: boolean;
  setRecordingSelected: (selected: boolean) => void;
  onRetest: () => void;
}) {
  const [consentOpenedFrom, setConsentOpenedFrom] = useState<
    'capture' | 'playback' | null
  >(null);
  const showRecordingConsent = consentOpenedFrom !== null;
  const { status, stream, devices, deviceId, inputLabel } = microphone;
  const isLive = status === 'live';
  const isMissing = status === 'no-device';
  const { recording, finish } = useMicTestRecording(
    isLive && consentOpenedFrom !== 'capture' ? stream : null,
  );
  const playback = recording.phase === 'ready' ? recording.clip : null;
  const failed = recording.phase === 'error';
  const capturing = recording.phase === 'recording';
  const now = useNow(capturing);
  const [input, setInput] = useState({ speaking: false, changedAt: 0 });
  const onSpeakingChange = useCallback((speaking: boolean) => {
    setInput({ speaking, changedAt: Date.now() });
  }, []);
  // 새 녹음은 이전 입력 상태를 이어받지 않는다.
  const isSilent =
    capturing &&
    (!input.speaking || input.changedAt < recording.startedAt) &&
    secondsBetween(Math.max(input.changedAt, recording.startedAt), now) >=
      silenceWarningSeconds;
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
    finish();
  }

  function selectRecording(selected: boolean) {
    setRecordingSelected(selected);
    setConsentOpenedFrom(null);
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
                      stream={capturing ? stream : null}
                      onSpeakingChange={onSpeakingChange}
                    />
                  </div>
                  <p
                    className={styles.helper}
                    data-warning={isSilent || failed}
                    aria-live='polite'
                  >
                    {failed
                      ? '다시 시도하거나 녹음 없이 대기실로 이동할 수 있어요'
                      : isMissing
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
          {showRecordingOption && (
            <RecordingOption
              checked={recordingSelected}
              onChange={(selected) => {
                if (selected)
                  setConsentOpenedFrom(playback ? 'playback' : 'capture');
                else setRecordingSelected(false);
              }}
            />
          )}
        </Dialog.Body>
        <Dialog.Footer>
          {onSkip && !playback && !failed && (
            <Button variant='secondary' size='large' onClick={onSkip}>
              나중에 하기
            </Button>
          )}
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
            disabled={!onStart && !canConfirm}
            onClick={onStart ?? confirm}
          >
            {onStart
              ? '마이크 테스트 시작'
              : failed
                ? '대기실로'
                : isMissing
                  ? '완료'
                  : '확인'}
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
