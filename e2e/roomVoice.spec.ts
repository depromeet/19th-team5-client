import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';

test.use({
  launchOptions: {
    args: ['--autoplay-policy=no-user-gesture-required'],
  },
});

test('keeps the room available after microphone permission is denied', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        throw new DOMException('denied', 'NotAllowedError');
      },
    }),
  );
  const sent: string[] = [];
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) =>
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type === 'room.join')
        ws.send(
          JSON.stringify({
            type: 'room.joined',
            payload: { participantId: 'p1' },
          }),
        );
    }),
  );
  await page.goto('/interviews/31/waiting-room');
  await page.getByRole('button', { name: '음성 참여' }).click();
  await expect(
    page.getByText('브라우저에서 마이크 사용을 허용해 주세요.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: '음성 다시 연결' }),
  ).toBeVisible();
  expect(sent).not.toContain('voice.join');
});

test.describe('realtime-dev audio', () => {
  test.skip(
    process.env.E2E_REALTIME_DEV !== '1',
    'Requires the local realtime-dev server.',
  );
  test('exchanges audio between two room members, synchronizes mute and releases the microphone', async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(60_000);
    const endpoint = new URL(process.env.VITE_REALTIME_URL ?? '');
    expect(endpoint.hostname).toBe('127.0.0.1');
    const roomId = String(Date.now());
    const contexts = await Promise.all(
      ['m1', 'm3'].map(() => browser.newContext({ baseURL })),
    );
    try {
      const pages = await Promise.all(contexts.map((c) => c.newPage()));
      for (const [index, page] of pages.entries()) {
        await mockRoomAccess(page, index === 0 ? 'm1' : 'm3');
        await page.addInitScript(() => {
          // Supply a deterministic tone without depending on host microphone hardware.
          navigator.mediaDevices.getUserMedia = async () => {
            const audio = new AudioContext();
            const tone = audio.createOscillator();
            const destination = audio.createMediaStreamDestination();
            tone.connect(destination);
            tone.start();
            await audio.resume();
            return destination.stream;
          };
          const peers: RTCPeerConnection[] = [];
          const original = window.RTCPeerConnection;
          window.RTCPeerConnection = class extends original {
            constructor(config?: RTCConfiguration) {
              super(config);
              peers.push(this);
            }
          };
          Object.defineProperty(window, 'voiceTestPeers', { value: peers });
        });
        await page.goto(`/interviews/${roomId}/waiting-room`);
        await page.getByRole('button', { name: '음성 참여' }).click();
        await expect(page.getByText('음성이 연결됐어요.')).toBeVisible({
          timeout: 15_000,
        });
      }
      for (const page of pages) {
        await expect
          .poll(
            () =>
              page.evaluate(async () => {
                // Supply a deterministic tone without depending on host microphone hardware.
                navigator.mediaDevices.getUserMedia = async () => {
                  const audio = new AudioContext();
                  const tone = audio.createOscillator();
                  const destination = audio.createMediaStreamDestination();
                  tone.connect(destination);
                  tone.start();
                  await audio.resume();
                  return destination.stream;
                };
                const peers: RTCPeerConnection[] = Reflect.get(
                  window,
                  'voiceTestPeers',
                );
                const stats = await peers[0].getStats();
                let bytes = 0;
                stats.forEach((s) => {
                  if (s.type === 'inbound-rtp' && s.kind === 'audio')
                    bytes += s.bytesReceived;
                });
                return bytes;
              }),
            { timeout: 12_000 },
          )
          .toBeGreaterThan(0);
      }
      const [one, two] = pages;
      await one.getByRole('button', { name: '음소거', exact: true }).click();
      await expect(two.getByText('면접관1 · 음소거')).toBeVisible();
      await one.getByRole('button', { name: '음소거 해제' }).click();
      await expect(two.getByText('면접관1 · 음소거')).toHaveCount(0);
      await one.evaluate(() => {
        const peers: RTCPeerConnection[] = Reflect.get(
          window,
          'voiceTestPeers',
        );
        Object.defineProperty(window, 'voiceTestMic', {
          value: peers[0].getSenders().find((s) => s.track?.kind === 'audio')
            ?.track,
        });
      });
      await one.getByRole('button', { name: '음성 나가기' }).click();
      await expect
        .poll(() =>
          one.evaluate(() => Reflect.get(window, 'voiceTestMic').readyState),
        )
        .toBe('ended');
    } finally {
      await Promise.all(contexts.map((c) => c.close()));
    }
  });
});
