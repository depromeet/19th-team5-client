/// <reference lib="dom" />
import type { Page } from '@playwright/test';

export type FakeMicMode = 'granted' | 'denied' | 'missing';

/** init script 시점에는 document가 비어 있어서 모드와 음량 조절 장치를 window에 둔다. */
const modeKey = '__fakeMicMode';
const trackKey = '__fakeMicTrack';
const gainsKey = '__fakeMicGains';
const contextsKey = '__fakeMicAudioContexts';

/**
 * 페이지가 열리기 전에 마이크 API를 가짜로 바꾼다.
 * granted: 무음으로 시작하는 입력 스트림(음량은 setFakeMicLevel로 바꾼다),
 * denied: 권한 거부, missing: 연결된 마이크 없음
 */
export async function installFakeMicrophone(
  page: Page,
  mode: FakeMicMode = 'granted',
) {
  await page.addInitScript(
    ({ key, gains, contexts, track, initialMode }) => {
      Reflect.set(window, key, initialMode);
      Reflect.set(window, gains, []);
      const currentMode = () => Reflect.get(window, key);

      // 페이지에서 만든 오디오를 모두 기억해 두었다가 setFakeMicLevel에서 다시 켠다.
      const audioContexts: AudioContext[] = [];
      Reflect.set(window, contexts, audioContexts);
      const NativeAudioContext = window.AudioContext;
      window.AudioContext = class extends NativeAudioContext {
        constructor(options?: AudioContextOptions) {
          super(options);
          audioContexts.push(this);
        }
      };

      const devices: MediaDeviceInfo[] = [
        {
          deviceId: 'built-in',
          groupId: 'built-in',
          kind: 'audioinput',
          label: 'MacBook Pro 마이크',
          toJSON: () => ({}),
        },
        {
          deviceId: 'airpods',
          groupId: 'airpods',
          kind: 'audioinput',
          label: 'AirPods Pro',
          toJSON: () => ({}),
        },
      ];

      navigator.mediaDevices.enumerateDevices = async () =>
        currentMode() === 'missing' ? [] : devices;

      navigator.mediaDevices.getUserMedia = async () => {
        if (currentMode() === 'denied') {
          throw new DOMException('Permission denied', 'NotAllowedError');
        }
        if (currentMode() === 'missing') {
          throw new DOMException('Requested device not found', 'NotFoundError');
        }
        const context = new AudioContext();
        const output = context.createMediaStreamDestination();
        const tone = context.createOscillator();
        const gain = context.createGain();
        gain.gain.value = 0;
        tone.connect(gain).connect(output);
        tone.start();
        Reflect.get(window, gains).push(gain);
        Reflect.set(window, track, output.stream.getAudioTracks()[0]);
        return output.stream;
      };
    },
    {
      key: modeKey,
      gains: gainsKey,
      contexts: contextsKey,
      track: trackKey,
      initialMode: mode,
    },
  );
}

export async function disconnectFakeMicrophone(page: Page) {
  await page.evaluate((key) => {
    const track: MediaStreamTrack = Reflect.get(window, key);
    track.stop();
    // stop()만 호출하면 기기 분리 시 발생하는 ended 이벤트가 전달되지 않는다.
    track.dispatchEvent(new Event('ended'));
  }, trackKey);
}

export async function setFakeMicMode(page: Page, mode: FakeMicMode) {
  await page.evaluate(
    ({ key, nextMode }) => Reflect.set(window, key, nextMode),
    { key: modeKey, nextMode: mode },
  );
}

/** 가짜 마이크로 들어오는 소리 크기를 바꾼다. 0은 무음, 1은 가장 큰 소리 */
export async function setFakeMicLevel(page: Page, level: number) {
  await page.evaluate(
    async ({ gains, contexts, value }) => {
      for (const gain of Reflect.get(window, gains)) gain.gain.value = value;
      // 사용자 조작 없이 만든 오디오는 자동 재생 정책으로 멈춰 있다.
      // 파형을 그리는 쪽의 오디오까지 모두 다시 켜야 소리 크기가 반영된다.
      const resumes: Promise<void>[] = [];
      for (const context of Reflect.get(window, contexts)) {
        if (context.state === 'suspended') resumes.push(context.resume());
      }
      await Promise.all(resumes);
    },
    { gains: gainsKey, contexts: contextsKey, value: level },
  );
}
