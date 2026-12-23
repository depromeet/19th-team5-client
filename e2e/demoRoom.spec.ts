import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from './support/memberRoom.ts';

test.use({ demoRoomIds: '19, 30, , 31, ' });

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
    const past = new Date(Date.now() - 7200000).toISOString();
    await page.route('**/api/v1/reservations', (route) =>
      route.fulfill({
        json: {
          items: [19, 30, 31, 32].map((id) => ({
            id,
            role,
            status: 'RESERVED',
            waitingRoomOpensAt:
              id === 31 && role === 'INTERVIEWER' ? past : future,
            room: {
              id,
              title: 'Interview',
              startsAt: id === 31 && role === 'INTERVIEWER' ? past : future,
              endsAt: id === 31 && role === 'INTERVIEWER' ? past : future,
            },
          })),
        },
      }),
    );
    let finishInterview: (() => void) | undefined;
    let left = false;
    await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      finishInterview = () =>
        send('interview.state', {
          stage: 'FINISHED',
          seatedParticipantIds: [],
        });
      ws.onMessage((raw) => {
        const { type, payload } = JSON.parse(String(raw));
        if (type === 'room.leave') left = true;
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
          send('interview.error', {
            reason: 'FAILED_PRECONDITION',
            metadata: { cause: 'stage-mismatch' },
          });
        }
      });
    });
    await installFakeMicrophone(page);
    await page.goto('/reservations/mine');
    const entry = page.getByRole('link', { name: '대기실 입장' });
    await expect(entry).toHaveCount(3);
    for (const id of [19, 30, 31]) {
      await expect(
        page.locator(`a[href="/interviews/${id}/waiting-room"]`),
      ).toBeVisible();
    }
    await page.locator('a[href="/interviews/31/waiting-room"]').click();
    await passMicTest(page);
    await expect(page.getByRole('heading', { name: '대기 중' })).toBeVisible();
    await expect(page.getByText(/남은 시간/)).toHaveCount(0);
    const start = page.getByRole('button', { name: '면접 시작하기' });
    if (role === 'INTERVIEWER') {
      await start.click();
      await expect(page.getByRole('heading', { name: '착석' })).toBeVisible();
    }
    await expect(start).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
    finishInterview?.();
    await expect(
      page.getByRole('heading', { name: '면접 종료' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: '평가표 작성하기' }),
    ).toHaveCount(0);
    // 면접자는 면접이 끝나면 종료 카드에서 로비로 돌아간다.
    if (role === 'INTERVIEWEE') {
      await page.getByRole('button', { name: '로비로 돌아가기' }).click();
      await expect(page).toHaveURL('/lobby');
    } else {
      await page.getByRole('link', { name: '내 예약으로 나가기' }).click();
    }
    await expect.poll(() => left).toBe(true);
    expect(errors).toEqual([]);
  });
}
