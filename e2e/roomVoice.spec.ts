import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from './support/memberRoom.ts';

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
      if (type === 'room.join') {
        ws.send(
          JSON.stringify({
            type: 'room.joined',
            payload: { participantId: 'p1' },
          }),
        );
        // 음성은 대기 단계가 끝난 뒤에만 열린다.
        ws.send(
          JSON.stringify({
            type: 'interview.state',
            payload: { stage: 'SEATING', seatedParticipantIds: [] },
          }),
        );
      }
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

test('대기 중에는 누구와도 음성을 주고받지 않고, 면접이 시작되면 음성에 참여할 수 있다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await installFakeMicrophone(page);
  await page.addInitScript(() => {
    const request = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = (constraints) => {
      Reflect.set(
        window,
        'micRequests',
        Number(Reflect.get(window, 'micRequests') ?? 0) + 1,
      );
      return request(constraints);
    };
  });
  const micRequests = () =>
    page.evaluate(() => Number(Reflect.get(window, 'micRequests') ?? 0));
  const sent: string[] = [];
  let startInterview: (() => void) | undefined;
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    startInterview = () =>
      send('interview.state', { stage: 'SEATING', seatedParticipantIds: [] });
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            nickname: 'Member',
            avatar: '1',
            role: 'INTERVIEWER',
            state: 'CONNECTED',
          },
        ],
      });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    });
  });
  await page.goto('/interviews/31/waiting-room');

  await passMicTest(page);
  // 입장 시 마이크 체크는 필수라서 체크하는 동안에만 마이크를 쓴다.
  const micTestRequests = await micRequests();
  expect(micTestRequests).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: '대기 중' })).toBeVisible();
  await expect(
    page.getByText('대기실에서는 서로의 목소리가 들리지 않아요.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '음성 참여' })).toHaveCount(0);

  startInterview?.();
  await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
  await expect(
    page.getByText('대기실에서는 서로의 목소리가 들리지 않아요.', {
      exact: false,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '마이크', exact: true }),
  ).toBeVisible();
  // 마이크 체크 뒤 대기 중에는 마이크를 다시 켜지도, 음성 참여를 보내지도 않았다.
  expect(await micRequests()).toBe(micTestRequests);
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
    test.setTimeout(90_000);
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
        // 음성은 대기 단계가 끝나 착석 단계가 되어야 열린다.
        await page
          .getByRole('button', { name: '마이크', exact: true })
          .click({ timeout: 45_000 });
        await expect(
          page.getByRole('button', { name: '마이크', exact: true }),
        ).toHaveAttribute('aria-pressed', 'true', {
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
      await two.getByRole('button', { name: '앉기' }).click();
      await expect(
        one
          .getByRole('listitem')
          .filter({ hasText: '면접자1' })
          .getByRole('img', { name: '말하는 중' }),
      ).toBeVisible();
      const interviewerMic = two
        .getByRole('region', { name: '참가자' })
        .getByRole('listitem')
        .filter({ hasText: '면접관1' })
        .getByRole('img', { name: /^마이크/ });
      await one.getByRole('button', { name: '마이크', exact: true }).click();
      await expect(interviewerMic).toHaveAccessibleName('마이크 꺼짐');
      await one.getByRole('button', { name: '마이크', exact: true }).click();
      await expect(interviewerMic).toHaveAccessibleName('마이크 켜짐');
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
      await one.getByRole('link', { name: '내 예약으로 나가기' }).click();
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
