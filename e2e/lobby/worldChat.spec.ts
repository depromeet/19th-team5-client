import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';

test('keeps the selected tab when expanding and collapsing world chat', async ({
  page,
}) => {
  await mockRoomAccess(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/lobby');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const open = button('월드 채팅과 공지 펼치기');
  await open.click();
  await button('공지').click();
  await button('전체 보기').click();
  const dialog = page.getByRole('dialog', { name: '월드 채팅과 공지' });
  await expect(dialog).toBeVisible();
  expect(await dialog.boundingBox()).toMatchObject({
    x: 348,
    y: 80,
    width: 1224,
    height: 1000,
  });
  await expect(button('공지')).toHaveAttribute('aria-pressed', 'true');
  await button('월드 채팅').click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button('월드 채팅')).toHaveAttribute('aria-pressed', 'true');
  await button('월드 채팅 접기').click();
  await expect(open).toBeVisible();
});
