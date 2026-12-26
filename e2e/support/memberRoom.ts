import { expect, type Page } from '@playwright/test';
import { type FakeMicMode, installFakeMicrophone } from './fakeMicrophone.ts';
import { micTestDialog, voiceReviewDialog } from './waitingRoom.ts';
import { disableWebGL } from './webgl.ts';

export async function mockRoomAccess(page: Page, memberId = 'room-ticket') {
  await page.addInitScript(() => {
    localStorage.setItem('moing:session', 'test');
    // 기존 회원의 면접방·예약 테스트는 이미 로비 안내를 마친 상태에서 시작한다.
    localStorage.setItem('moing:lobby-tour:member@example.test', '1');
  });
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/reissue'))
      return route.fulfill({ json: { accessToken: 'test' } });
    expect(route.request().headers().authorization).toBe('Bearer test');
    if (path.endsWith('/members/me'))
      return route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: 'Member',
          avatarId: 1,
          careerLevel: 'UNDER_1Y',
          createdAt: '2026-12-01T00:00:00Z',
        },
      });
    if (path === '/api/v1/reservations' || path.endsWith('/interviewees'))
      return route.fulfill({ json: { items: [] } });
    if (path.endsWith('/evaluations'))
      return route.fulfill({
        json: {
          deadline: new Date(Date.now() + 300_000).toISOString(),
          interviewees: [],
        },
      });
    expect(path).toBe('/api/v1/auth/ws-ticket');
    return route.fulfill({ json: { ticket: memberId, expiresIn: 30 } });
  });
}

/** 마이크 체크는 건너뛸 수 없어서 끝까지 마친다. 페이지를 열기 전에 가짜 마이크를 설치해야 한다. */
export async function passMicTest(page: Page) {
  const micTest = micTestDialog(page);
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await micTest.getByRole('button', { name: '완료', exact: true }).click();
  await voiceReviewDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

export async function openWaitingRoom(
  page: Page,
  mic?: FakeMicMode,
  role: 'INTERVIEWEE' | 'INTERVIEWER' = 'INTERVIEWEE',
) {
  await disableWebGL(page);
  await mockRoomAccess(page);
  if (mic) await installFakeMicrophone(page, mic);
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            nickname: '회원',
            role,
            avatar: '1',
            state: 'CONNECTED',
          },
        ],
      });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    });
  });
  return page.goto('/interviews/31/waiting-room');
}
