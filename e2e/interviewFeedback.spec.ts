import { expect, test } from '@playwright/test';
import { mockRoomAccess } from './support/memberRoom.ts';

test('평가 주소를 직접 열어도 로그인과 면접 정보 없이 예시 평가를 시작하지 않는다', async ({
  page,
}) => {
  for (const path of ['/write-review', '/received-review']) {
    await page.goto(path);
    await expect(
      page.getByRole('link', { name: '로그인 후 확인해 주세요.' }),
    ).toHaveAttribute('href', '/login');
  }
  await mockRoomAccess(page);
  for (const path of ['/write-review', '/received-review']) {
    await page.goto(path);
    await expect(
      page.getByText('조회할 면접 정보를 찾을 수 없어요.'),
    ).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
  }
});
