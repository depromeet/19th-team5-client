import { expect, type Page, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { interviewRoomUrl } from '../support/interviewRoom.ts';
import { moveToReservedRoomTime } from '../support/reservation.ts';
import { enterWaitingRoom, finishMicTest } from '../support/waitingRoom.ts';

/** 역할마다 면접방에 들어오자마자 보이는 화면 */
const roomEntrance = {
  interviewee: (page: Page) =>
    page.getByRole('heading', { name: '면접자 A로 면접에 참여합니다' }),
  interviewer: (page: Page) =>
    page.getByRole('dialog', { name: '면접관 질문 카드' }),
};

/** 역할마다 대기실 우측 하단에서 펼쳐 보는 서류 */
const documentToggle = {
  interviewee: (page: Page) =>
    page.getByRole('button', { name: '내 자소서 펼치기' }),
  interviewer: (page: Page) =>
    page.getByRole('button', { name: '내 사전 질문 펼치기' }),
};

test('시작 3초 전에는 김대리 연습 종료 확인창도 자동으로 닫힌다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewee');
  await finishMicTest(page);
  await page.keyboard.press('Space');
  const practice = page.getByRole('dialog', { name: '김대리' });
  await practice.getByRole('button', { name: '연습하기' }).click();
  await practice.getByRole('button', { name: '연습 끝내기' }).click();
  const confirm = page.getByRole('dialog', { name: '연습을 종료할까요?' });
  await expect(confirm).toBeVisible();

  await moveToReservedRoomTime(page, -3_000, { pause: true });
  await expect(page.getByText('3초뒤 면접이 시작됩니다.')).toBeVisible();
  await expect(confirm).toBeHidden();
  await expect(practice).toBeHidden();

  await page.clock.resume();
  await page.clock.fastForward(3_000);
  await expect(page).toHaveURL(interviewRoomUrl);
  await expect(roomEntrance.interviewee(page)).toBeVisible();
});

for (const role of ['interviewee', 'interviewer'] as const) {
  test(`시작 3초 전 카운트다운이 끝나면 ${role} 역할로 면접방에 들어간다`, async ({
    page,
  }) => {
    await installFakeMicrophone(page);
    await enterWaitingRoom(page, role);
    await finishMicTest(page);
    // 서류는 대기실에 들어온 뒤부터 카운트다운이 시작되기 전까지 볼 수 있다.
    await expect(documentToggle[role](page)).toBeVisible();

    // 시작 3초 전에 시계를 멈춰 카운트다운이 시작되는 순간을 확인한다.
    await moveToReservedRoomTime(page, -3_000, { pause: true });
    await expect(page.getByText('3초뒤 면접이 시작됩니다.')).toBeVisible();
    // 카운트다운 동안에는 하단 독과 참가자 목록, 서류를 숨긴다.
    await expect(page.getByRole('region', { name: '참가자' })).toBeHidden();
    await expect(documentToggle[role](page)).toHaveCount(0);

    await page.clock.resume();
    await page.clock.fastForward(3_000);
    await expect(page).toHaveURL(interviewRoomUrl);
    await expect(page.getByRole('heading', { name: '면접방' })).toBeAttached();
    await expect(roomEntrance[role](page)).toBeVisible();
  });
}
