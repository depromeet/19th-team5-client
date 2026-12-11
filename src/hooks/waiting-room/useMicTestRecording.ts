import { useEffect, useRef, useState } from 'react';

export const micTestSeconds = 10;
export type MicTestClip = { blob: Blob; duration: number };
type Recording =
  | { phase: 'idle' | 'finishing' | 'error' }
  | { phase: 'recording'; startedAt: number }
  | { phase: 'ready'; clip: MicTestClip };

/** 테스트 화면이 소유하는 임시 녹음. 입력 트랙의 수명은 대기실이 관리한다. */
export function useMicTestRecording(stream: MediaStream | null) {
  const [recording, setRecording] = useState<Recording>({ phase: 'idle' });
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!stream) {
      setRecording({ phase: 'idle' });
      return;
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
      recorder.start();
    } catch {
      setRecording({ phase: 'error' });
      return;
    }

    const chunks: Blob[] = [];
    const started = performance.now();
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const stop = () => {
      if (recorder.state !== 'recording') return;
      setRecording({ phase: 'finishing' });
      recorder.stop();
    };
    const timeout = window.setTimeout(stop, micTestSeconds * 1000);
    recorder.addEventListener(
      'dataavailable',
      ({ data }) => {
        if (data.size) chunks.push(data);
      },
      options,
    );
    recorder.addEventListener(
      'stop',
      () => {
        window.clearTimeout(timeout);
        const blob = new Blob(chunks, {
          type: recorder.mimeType || chunks[0]?.type,
        });
        const duration = Math.min(
          micTestSeconds,
          (performance.now() - started) / 1000,
        );
        setRecording(
          blob.size
            ? { phase: 'ready', clip: { blob, duration } }
            : { phase: 'error' },
        );
      },
      options,
    );
    recorder.addEventListener(
      'error',
      () => {
        controller.abort();
        window.clearTimeout(timeout);
        if (recorder.state !== 'inactive') recorder.stop();
        setRecording({ phase: 'error' });
      },
      options,
    );
    stopRef.current = stop;
    setRecording({ phase: 'recording', startedAt: Date.now() });
    return () => {
      stopRef.current = null;
      window.clearTimeout(timeout);
      controller.abort();
      if (recorder.state !== 'inactive') recorder.stop();
    };
  }, [stream]);

  return { recording, finish: () => stopRef.current?.() };
}
