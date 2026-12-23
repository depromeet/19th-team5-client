import { expect, type Page } from '@playwright/test';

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

export async function skipMicTest(page: Page) {
  await page.getByRole('button', { name: '나중에 하기' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
