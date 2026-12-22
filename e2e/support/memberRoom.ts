import { expect, type Page } from '@playwright/test';
import { micTestDialog, voiceReviewDialog } from './waitingRoom.ts';

export async function mockRoomAccess(page: Page, memberId = 'room-ticket') {
  await page.addInitScript(() => localStorage.setItem('moing:session', 'test'));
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
  await micTest.getByRole('button', { name: '마이크 테스트 시작' }).click();
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await micTest.getByRole('button', { name: '완료', exact: true }).click();
  await voiceReviewDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** 마이크 권한 안내를 넘긴다. */
export async function skipMicPermission(page: Page) {
  await page.getByRole('button', { name: '나중에 하기' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
