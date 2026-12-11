import { expect, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import {
  bookReservedRoom,
  moveToReservedRoomTime,
} from '../support/reservation.ts';
import {
  enterWaitingRoom,
  finishMicTest,
  waitingRoomUrl,
} from '../support/waitingRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

test('면접관은 로비에서 쓴 질문지를 대기실에서 읽기 전용으로 본다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await bookReservedRoom(page, 'interviewer');
  await moveToReservedRoomTime(page, -30 * 60_000);
  await page.goto('/lobby');
  await page
    .getByRole('complementary', { name: '면접자 서류 도착!' })
    .getByRole('button', { name: '질문지 작성' })
    .click();
  const lobbySheet = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await page
    .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
    .click();
  await page
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('예약 완료율 18%는 어떤 지표로 확인했나요?');
  await page
    .getByRole('textbox', { name: '질문 의도' })
    .fill('성과를 숫자로 검증하는 습관이 있는지 보고 싶어요');
  await page.getByRole('button', { name: '로비로 나가기' }).click();
  await page
    .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
    .getByRole('button', { name: '로비로 나가기' })
    .click();
  await expect(lobbySheet).toBeHidden();
  await moveToReservedRoomTime(page, -15 * 60_000);

  await page
    .getByRole('complementary', { name: '인성면접 A룸, 대기실이 열렸어요.' })
    .getByRole('button', { name: '대기실 입장' })
    .click();
  await expect(page).toHaveURL(waitingRoomUrl);
  await finishMicTest(page);

  // 대기실에서는 질문지를 고칠 수 없어 Q 단축키와 독의 질문지 버튼이 없다.
  await page.keyboard.press('q');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^질문지/ })).toHaveCount(0);

  // 우측 하단 버튼에 마우스를 올리면 요약 카드로 펼친다.
  await page.getByRole('button', { name: '내 사전 질문 펼치기' }).hover();
  const card = page.getByRole('complementary', { name: '작성한 질문 1개' });
  await expect(card).toContainText('대기실에서는 읽기만 할 수 있어요');
  await expect(card).toContainText('면접자 A질문 1개');

  await card.getByRole('button', { name: '상세보기' }).click();
  await expect(card).toBeHidden();
  const sheet = page.getByRole('dialog', { name: '작성한 질문지' });
  await expect(
    sheet.getByRole('heading', { name: '면접자 A에게 물어볼 질문 1개' }),
  ).toBeVisible();
  await expect(
    sheet.getByText('예약 완료율 18%는 어떤 지표로 확인했나요?'),
  ).toBeVisible();
  await expect(
    sheet.getByText('성과를 숫자로 검증하는 습관이 있는지 보고 싶어요'),
  ).toBeVisible();
  await expect(sheet.getByRole('textbox')).toHaveCount(0);

  const editActions = sheet.getByRole('button', {
    name: /추가|수정|저장|삭제/,
  });
  await expect(editActions).toHaveCount(0);

  // 다른 면접자에게는 아직 질문을 쓰지 않았다.
  await sheet.getByRole('button', { name: '면접자 B로 변경' }).click();
  await expect(
    sheet.getByText('이 면접자에게 작성한 질문이 없어요'),
  ).toBeVisible();

  await expect(editActions).toHaveCount(0);
  await expect(sheet.getByRole('textbox')).toHaveCount(0);
  await sheet.getByRole('button', { name: '대기실로 돌아가기' }).click();
  await expect(sheet).toBeHidden();
});

test('면접관 대기실에는 김대리가 없어 말 걸기 안내가 없고 Space로 아무것도 열리지 않는다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await disableWebGL(page);
  await enterWaitingRoom(page, 'interviewer');
  await finishMicTest(page);

  await expect(
    page.getByRole('heading', { name: '면접관 대기실' }),
  ).toBeAttached();
  // 3D 장면도 김대리가 있는 면접자 대기실이 아니라 면접관 대기실을 고른다.
  await expect(
    page.getByText('3D 면접관 대기실을 표시할 수 없어요', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /김대리/ })).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
