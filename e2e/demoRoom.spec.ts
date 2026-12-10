import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';

test.use({ demoRoomId: '31' });

for (const role of ['INTERVIEWER', 'INTERVIEWEE']) {
  test(`allows early demo entry as ${role} and follows the server stage`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (
        ['error', 'warning'].includes(msg.type()) &&
        !/WebGL|THREE\./i.test(msg.text())
      )
        errors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(String(res.status()));
    });
    await mockRoomAccess(page);
    const future = new Date(Date.now() + 7200000).toISOString();
    await page.route('**/api/v1/reservations', (route) =>
      route.fulfill({
        json: {
          items: [31, 32].map((id) => ({
            id,
            role,
            status: 'RESERVED',
            waitingRoomOpensAt: future,
            room: { id, title: 'Interview', startsAt: future, endsAt: future },
          })),
        },
      }),
    );
    await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      ws.onMessage((raw) => {
        const { type, payload } = JSON.parse(String(raw));
        if (type === 'room.join') {
          send('room.joined', { participantId: 'self' });
          send('room.participants', {
            participants: [
              {
                participantId: 'self',
                role,
                nickname: 'Member',
                avatar: '1',
                state: 'CONNECTED',
                ready: false,
              },
            ],
          });
          send('interview.state', {
            stage: 'WAITING',
            seatedParticipantIds: [],
          });
        }
        if (type === 'interview.advanceStage') {
          expect(payload).toEqual({ expectedStage: 'WAITING' });
          send('interview.state', {
            stage: 'SEATING',
            seatedParticipantIds: [],
          });
        }
      });
    });
    await page.goto('/reservations/mine');
    const entry = page.getByRole('link', { name: '대기실 입장' });
    await expect(entry).toHaveCount(1);
    await expect(entry).toHaveAttribute('href', '/interviews/31/waiting-room');
    await entry.click();
    await expect(page.getByRole('heading', { name: '대기 중' })).toBeVisible();
    const start = page.getByRole('button', { name: '면접 시작하기' });
    if (role === 'INTERVIEWER') {
      await start.click();
      await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
    }
    await expect(start).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
