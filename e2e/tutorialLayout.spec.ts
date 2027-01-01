import { expect, type Locator } from '@playwright/test';
import { test } from './support/account.ts';
import { issueVisitorPass, skipTutorial } from './support/signup.ts';
import { disableWebGL } from './support/webgl.ts';

async function expectSeparate(first: Locator, second: Locator) {
  await expect
    .poll(async () => {
      const a = await first.boundingBox();
      const b = await second.boundingBox();
      return (
        !!a &&
        !!b &&
        (a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y)
      );
    })
    .toBe(true);
}

test('대기실 크기가 바뀌어도 타이머와 참가자 목록 위에 안내가 겹치지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/tutorial');
  await page.getByRole('button', { name: '면접자 시작하기' }).click();
  const timer = page.getByRole('timer');
  const coach = page.getByRole('complementary', { name: '면접자 연습 안내' });
  const people = page.getByRole('region', { name: '참가자' });
  await expectSeparate(people, coach);
  await expectSeparate(timer, coach);
  await coach.getByRole('button', { name: '다음' }).click();
  await expect(coach).toContainText('등록한 서류로 면접을 준비해요');
  await coach.getByRole('button', { name: '다음' }).click();
  // 김대리 말 걸기 안내는 위치만 보여 주고 코치마크의 ‘다음’으로 넘어간다.
  await expect(coach).toContainText('김대리에게 말을 걸어보세요');
  await expect(coach.getByRole('button', { name: '다음' })).toBeEnabled();
  const talk = page.getByRole('button', { name: /김대리에게 말 걸기/ });
  await expect(talk).toBeVisible();
  await expect(talk.locator('xpath=ancestor::*[@inert]')).toHaveCount(1);
  await expectSeparate(timer, talk);
  await expectSeparate(people, coach);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await expectSeparate(timer, talk);
  await expectSeparate(people, coach);
});

test('가로 화면에서 로비 안내가 예약을 막고 닫은 뒤에는 다시 뜨지 않는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await issueVisitorPass(page);
  await page.getByRole('link', { name: '로비로 입장하기' }).click();
  const dialog = page.getByRole('dialog');
  const skip = dialog.getByRole('button', { name: '건너뛰기' });
  await skip.click();
  await skip.click();
  await expect(dialog).toHaveAccessibleName('방향키로 이동해 보세요');
  const next = dialog.getByRole('button', { name: '다음' });
  await next.press('Space');
  await expect(dialog).toHaveAccessibleName('면접방 예약');
  await expect(page).toHaveURL('/lobby');
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(next).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(dialog).toHaveAccessibleName('예약한 면접 확인');
  await expect(next).toBeInViewport({ ratio: 1 });
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: '면접방 예약' }).click();
  await expect(page).toHaveURL('/lobby/booking');
});

test('예약 조회가 늦어도 로비 안내를 닫고 바로 이동하면 뒤로가기와 새로고침 뒤 다시 뜨지 않는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await issueVisitorPass(page);
  await page.getByRole('link', { name: '로비로 입장하기' }).click();
  await page.route('**/api/v1/reservations', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 750));
    await route.fallback();
  });
  await skipTutorial(page);
  await page.keyboard.press('Space');
  await expect(page).toHaveURL('/lobby/booking');
  await page.goBack();
  await expect(page).toHaveURL('/lobby');
  const tour = page.getByRole('dialog', { name: '방향키로 이동해 보세요' });
  await expect(tour).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: '면접 연습장' })).toBeVisible();
  await expect(tour).toHaveCount(0);
});

test('튜토리얼 허브 첫 자동 포커스와 키보드 이동에 포커스 표시가 유지된다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto('/tutorial');
  const dialog = page.getByRole('dialog');
  const start = dialog.getByRole('button', { name: '면접자 시작하기' });
  const skip = dialog.getByRole('button', { name: '건너뛰기' });
  await expect(start).toBeFocused();
  await expect(start).toHaveCSS('outline-style', 'solid');
  await expect(start).toHaveCSS('outline-width', '2px');
  await page.keyboard.press('Shift+Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('outline-style', 'solid');
  await expect(skip).toHaveCSS('outline-width', '2px');
  await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await expect(start).toHaveCSS('outline-style', 'solid');
  await expect(start).toHaveCSS('outline-width', '2px');
});
