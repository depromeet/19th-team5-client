import { expect, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { enterWaitingRoom, finishMicTest } from '../support/waitingRoom.ts';

test('면접자는 대기실에서 내 자소서를 읽기 전용으로 본다', async ({ page }) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewee');
  await finishMicTest(page);

  // 아직 펼쳐 보지 않은 버튼에는 확인 전 표시가 있다.
  const toggle = page.getByRole('button', { name: '내 자소서 펼치기' });
  await expect(toggle).toHaveAccessibleName('내 자소서 펼치기 · 확인 전');
  await toggle.click();
  const card = page.getByRole('complementary', { name: '자기소개서 2문항' });
  await expect(card).toContainText('이력·포트폴리오 1개 · 면접관에게 공유됨');
  await expect(card.getByText('Q1. 지원 동기')).toBeVisible();
  await expect(
    card.getByText(/좌석 예약 서비스를 리디자인하면서/),
  ).toBeVisible();

  // 마우스를 치워도 카드는 그대로 있고, 닫기를 눌러야 버튼으로 돌아간다.
  await page.mouse.move(0, 0);
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: '내 자소서 접기' }).click();
  await expect(card).toBeHidden();
  await expect(toggle).toBeVisible();
  // 한 번 펼쳐 본 뒤에는 확인 전 표시가 사라진다.
  await expect(toggle).toHaveAccessibleName('내 자소서 펼치기');

  await toggle.click();
  await card.getByRole('button', { name: '자세히 보기' }).click();
  const resume = page.getByRole('dialog', { name: '내 자소서' });
  await expect(resume.getByText('면접관에게 공유됨 · 읽기 전용')).toBeVisible();
  await expect(resume.getByText('Q1. 지원 동기')).toBeVisible();
  await expect(
    resume.getByText(/좌석 예약 서비스를 리디자인하면서/),
  ).toBeVisible();
  await expect(resume.getByText('Q2. 협업 경험')).toBeVisible();
  await expect(resume.getByRole('textbox')).toHaveCount(0);
  await resume.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await expect(resume.getByText('좌석 예약 서비스 리디자인')).toBeVisible();
  await resume.getByRole('button', { name: '열어보기' }).click();
  const file = page.getByRole('dialog', { name: '포트폴리오_2026.pdf' });
  await expect(file.getByText(/미리보기를 불러올 수 없어요/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(file).toBeHidden();
  await expect(resume.getByRole('tab', { selected: true })).toHaveText(
    '이력 · 포트폴리오',
  );

  await page.keyboard.press('Escape');
  await expect(resume).toBeHidden();
});

test('키보드로도 내 자소서 카드를 펼치고 접는다', async ({ page }) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewee');
  await finishMicTest(page);

  const toggle = page.getByRole('button', { name: '내 자소서 펼치기' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  const card = page.getByRole('complementary', { name: '자기소개서 2문항' });
  await expect(card.getByRole('button', { name: '자세히 보기' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(toggle).toBeFocused();
});
