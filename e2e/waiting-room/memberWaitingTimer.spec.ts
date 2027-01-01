import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

const openedAt = '2026-12-24T01:00:00.000Z';
const interviewAt = '2026-12-24T01:20:00.000Z';
const browserNow = '2026-12-24T01:10:00.000Z';

async function setupRoom(
  page: Page,
  status: 'RESERVED' | 'ATTENDED',
  timing: { serverTime: string; stageEndTime: string } | undefined = undefined,
) {
  await mockRoomAccess(page);
  await disableWebGL(page);
  await installFakeMicrophone(page);
  await page.clock.setFixedTime(new Date(browserNow));
  await page.route('**/api/v1/reservations', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 31,
            role: 'INTERVIEWEE',
            status,
            waitingRoomOpensAt: openedAt,
            room: {
              id: 31,
              title: '인성면접 A룸',
              status: 'WAITING',
              startsAt: openedAt,
              endsAt: '2026-12-24T01:50:00.000Z',
            },
          },
        ],
      },
    }),
  );
  let seat: () => void = () => {
    throw new Error('대기실 연결 전');
  };
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    seat = () =>
      send('interview.state', { stage: 'SEATING', seatedParticipantIds: [] });
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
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
        ],
      });
      send('interview.state', {
        stage: 'WAITING',
        seatedParticipantIds: [],
        ...timing,
      });
    });
  });
  await page.goto('/interviews/31/waiting-room');
  return { seat: () => seat() };
}

for (const status of ['RESERVED', 'ATTENDED'] as const) {
  test(`${status} 예약은 대기실 오픈 시각 20분 후를 면접 시작으로 표시한다`, async ({
    page,
  }) => {
    await setupRoom(page, status);
    await expect(page.getByTitle('인성면접 A룸')).toBeVisible();
    await expect(page.getByRole('timer')).toContainText('면접 시작까지 10:00');
  });
}

test('서버 시각을 우선하고 0초에도 서버 착석 신호를 기다린다', async ({
  page,
}) => {
  const room = await setupRoom(page, 'ATTENDED', {
    serverTime: '2026-12-24T01:19:55.000Z',
    stageEndTime: interviewAt,
  });
  await expect(page.getByRole('timer')).toContainText('면접 시작까지 00:05');
  await page.clock.setFixedTime(new Date('2026-12-24T01:10:05.000Z'));
  await expect(page.getByText('곧 면접이 시작됩니다.')).toBeVisible();
  await expect(page.getByRole('region', { name: '참가자' })).toBeHidden();
  await expect(
    page.getByRole('button', { name: '내 자소서 펼치기' }),
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: '앉기' })).toHaveCount(0);
  room.seat();
  await expect(page.getByRole('button', { name: '앉기' })).toBeVisible();
});

test.describe('시연방', () => {
  test.use({ demoRoomIds: '31' });
  test('서버 종료 시각이 없는 시연방은 예약 대신 입장부터 20분을 표시한다', async ({
    page,
  }) => {
    await setupRoom(page, 'RESERVED');
    await expect(page.getByTitle('인성면접 A룸')).toBeVisible();
    const timer = page.getByRole('timer');
    await expect(timer).toContainText('면접 시작까지 20:00');
    await page.clock.setFixedTime(new Date('2026-12-24T01:11:00.000Z'));
    await expect(timer).toContainText('면접 시작까지 19:00');
    const status = page.getByTitle('인성면접 A룸');
    for (const width of [1920, 390, 320]) {
      await page.setViewportSize({
        width,
        height: width === 1920 ? 1080 : 900,
      });
      await expect(status).toBeInViewport({ ratio: 1 });
      if (width === 1920) {
        await page.evaluate(async () => {
          await document.fonts.ready;
        });
        await expect(status.getByRole('heading')).toHaveCSS(
          'font-size',
          '18px',
        );
        await expect(timer).toHaveCSS('font-size', '18px');
        await expect(status).toHaveCSS('width', '433px');
      }
      await expect(timer).toBeInViewport({ ratio: 1 });
    }
  });
});
