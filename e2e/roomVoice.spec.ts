import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from './support/memberRoom.ts';
import { disableWebGL } from './support/webgl.ts';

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

test('면접관은 마이크 체크 후 음소거로 대기 음성에 참여하고 착석 시 연결을 재사용한다', async ({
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
  const muted: boolean[] = [];
  let startInterview: (() => void) | undefined;
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    startInterview = () =>
      send('interview.state', { stage: 'SEATING', seatedParticipantIds: [] });
    ws.onMessage((raw) => {
      const { type, payload } = JSON.parse(String(raw));
      if (type === 'voice.setMuted') muted.push(payload.muted);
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

  await expect.poll(micRequests).toBeGreaterThan(0);
  const micTestRequests = await micRequests();
  await passMicTest(page);
  await expect(page.getByRole('heading', { name: '대기 중' })).toBeVisible();
  await expect.poll(() => sent).toContain('voice.join');
  expect(sent).toContain('voice.setMuted');
  expect(sent.indexOf('room.completeMicCheck')).toBeLessThan(
    sent.indexOf('voice.join'),
  );
  const voiceRequests = await micRequests();
  expect(voiceRequests).toBeGreaterThan(micTestRequests);
  const mic = page.getByRole('button', { name: '마이크', exact: true });
  await mic.click();
  await expect.poll(() => muted).toEqual([true, false]);

  // GPU가 없는 환경에서도 면접장 모듈이 도착하기 전의 상태를 재현한다.
  await page.evaluate(() => {
    const prototype = HTMLCanvasElement.prototype;
    prototype.getContext = new Proxy(prototype.getContext, {
      apply(target, canvas, args) {
        if (args[0] === 'webgl2' && !canvas.isConnected)
          return { getExtension: () => null, getParameter: () => 'GPU' };
        return Reflect.apply(target, canvas, args);
      },
    });
  });
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/InterviewRoomCanvas-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  try {
    startInterview?.();
    await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
    await expect(page.getByText('면접장으로 이동할게요')).toBeVisible();
    await expect(mic).toHaveAttribute('aria-pressed', 'true');
    await mic.click();
    await expect.poll(() => muted).toEqual([true, false, true]);
    await expect(mic).toHaveAttribute('aria-pressed', 'false');
  } finally {
    release?.();
  }
  expect(await micRequests()).toBe(voiceRequests);
  expect(sent.filter((type) => type === 'voice.join')).toHaveLength(1);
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
        // 대기실 마이크와 구분해 착석 단계의 면접장 마이크를 켠다.
        await expect(page.getByRole('heading', { name: '착석' })).toBeAttached({
          timeout: 45_000,
        });
        await page.getByRole('button', { name: '마이크', exact: true }).click();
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
      await two.evaluate(() => {
        const peers: RTCPeerConnection[] = Reflect.get(
          window,
          'voiceTestPeers',
        );
        Object.defineProperty(window, 'voiceTestMic', {
          value: peers[0].getSenders().find((s) => s.track?.kind === 'audio')
            ?.track,
        });
      });
      await two.getByRole('button', { name: '면접 나가기' }).click();
      await two.getByRole('button', { name: '나가기', exact: true }).click();
      await expect(two).toHaveURL('/lobby');
      await expect
        .poll(() =>
          two.evaluate(() => Reflect.get(window, 'voiceTestMic').readyState),
        )
        .toBe('ended');
    } finally {
      await Promise.all(contexts.map((c) => c.close()));
    }
  });
});

test('면접자의 대기실 마이크와 김대리 연습은 방 음성에 참여하지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await disableWebGL(page);
  await installFakeMicrophone(page);
  for (const endpoint of ['cover-letters', 'experiences', 'portfolios']) {
    await page.route(`**/members/me/${endpoint}`, (route) =>
      route.fulfill({ json: { items: [] } }),
    );
  }
  const sent: string[] = [];
  let advance = () => {};
  let unsolicitedVoice = () => {};
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    advance = () =>
      send('interview.state', { stage: 'SEATING', seatedParticipantIds: [] });
    unsolicitedVoice = () =>
      send('voice.offer', { offerId: 1, sdp: 'not-a-real-offer' });
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            nickname: '면접자',
            role: 'INTERVIEWEE',
            avatar: '2',
            state: 'CONNECTED',
          },
          {
            participantId: 'other',
            nickname: '다른 면접자',
            role: 'INTERVIEWEE',
            avatar: '1',
            state: 'CONNECTED',
          },
          {
            participantId: 'interviewer',
            nickname: '면접관',
            role: 'INTERVIEWER',
            avatar: '1',
            state: 'CONNECTED',
          },
        ],
      });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: null });
    });
  });
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  const mic = page.getByRole('button', { name: '마이크', exact: true });
  await mic.click();
  await expect(page.getByText('마이크 켜짐', { exact: true })).toBeVisible();
  await page.evaluate(() => {
    Reflect.set(
      window,
      '__waitingTrack',
      Reflect.get(window, '__fakeMicTrack'),
    );
  });
  unsolicitedVoice();
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  await page.getByRole('button', { name: '연습하기', exact: true }).click();
  await expect(page.getByText('남은 연습 시간')).toBeVisible();
  await expect(page.getByRole('region', { name: '면접 음성' })).toHaveCount(0);
  expect(sent.filter((type) => type.startsWith('voice.'))).toEqual([]);
  advance();
  await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => Reflect.get(window, '__waitingTrack').readyState),
    )
    .toBe('ended');
  // 면접실(#167)에서는 착석 단계가 되면 면접자가 마이크를 끈 채로 음성에 자동 참여한다.
  await expect
    .poll(() => sent.filter((type) => type === 'voice.join'))
    .toHaveLength(1);
});
