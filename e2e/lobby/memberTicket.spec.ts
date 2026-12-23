import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';

for (const role of ['INTERVIEWEE', 'INTERVIEWER'] as const) {
  test(`shows current and refreshed ticket balance for ${role}`, async ({
    page,
  }) => {
    const candidate = role === 'INTERVIEWEE';
    const room = {
      id: 41,
      title: '인성면접 A룸',
      status: 'OPEN',
      myReservationId: null,
      startsAt: '2026-12-23T05:00:00Z',
      endsAt: '2026-12-23T05:50:00Z',
      seats: {
        INTERVIEWEE: { remaining: 1, total: 2 },
        INTERVIEWER: { remaining: 1, total: 2 },
      },
    };
    let balance = candidate ? 2 : 0;
    await mockRoomAccess(page);
    await page.clock.setFixedTime(new Date('2026-12-22T23:00:00Z'));
    await page.route('**/members/me', (route) =>
      route.fulfill({
        json: {
          email: 'member@example.test',
          nickname: '회원',
          avatarId: 1,
          createdAt: '2026-12-01T00:00:00Z',
          ticketBalance: balance,
        },
      }),
    );
    await page.route('**/interview-rooms?*', (route) =>
      route.fulfill({ json: { items: [room] } }),
    );
    await page.route('**/reservations', (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      expect(route.request().postDataJSON()).toEqual({ roomId: room.id, role });
      if (candidate) balance--;
      return route.fulfill({
        status: 201,
        json: {
          id: 501,
          role,
          room,
          status: 'RESERVED',
          cancelableUntil: '2026-12-23T04:00:00Z',
          waitingRoomOpensAt: '2026-12-23T04:50:00Z',
        },
      });
    });
    await page.goto('/lobby/booking');
    await expect(page.locator('header').first()).toContainText(`${balance}장`);
    await page.getByRole('button', { name: '역할 선택 완료' }).click();
    if (!candidate) {
      await expect(page.locator('[data-shortage="true"] svg')).toBeVisible();
      await page.getByRole('button', { name: '면접관으로 참여하기' }).click();
      await expect(
        page.getByText('담당 평가를 모두 제출하면 1장 지급'),
      ).toBeVisible();
      await page.getByRole('button', { name: '확인', exact: true }).click();
    }
    const reserve = page.getByRole('button', { name: '예약하기', exact: true });
    await reserve.click();
    const dialog = page.getByRole('dialog').last();
    await expect(dialog).toContainText(`보유 면접권 ${balance}장`);
    await expect(dialog.locator('[data-shortage="false"] svg')).toHaveCount(1);
    await dialog.getByRole('button', { name: '예약하기' }).click();
    const receipt = page.getByRole('dialog', {
      name: '면접 예약이 완료됐어요',
    });
    await expect(receipt).toContainText(
      candidate ? '면접자로 참여' : '면접관으로 참여',
    );
    await expect(receipt).toContainText('13:50부터');
    await expect(receipt).toContainText('13:00 전까지');
    await expect(receipt.locator('dd').first()).toHaveText(
      candidate ? '1장' : '0장',
    );
  });
}
