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

test('면접관은 기존 질문을 그대로 두고 대기실에서 면접자마다 3개까지 추가한다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  // 대기실이 열린 뒤(시작 10분 전)에도 로비에서는 질문지를 고칠 수 있다.
  await bookReservedRoom(page, 'interviewer');
  await moveToReservedRoomTime(page, -10 * 60_000);
  await page.goto('/lobby');
  await page.getByRole('button', { name: '질문지 작성' }).click();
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
  await expect(card).toContainText(
    '면접자마다 질문을 3개까지 추가할 수 있어요',
  );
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

  await expect(sheet.getByRole('button', { name: '질문 추가' })).toBeEnabled();
  await sheet.getByRole('button', { name: '면접자 B로 변경' }).click();
  const add = sheet.getByRole('button', { name: '질문 추가', exact: true });
  await add.click();
  const save = sheet.getByRole('button', { name: '저장', exact: true });
  const text = sheet.getByRole('textbox', { name: '질문', exact: true });
  await expect(save).toBeDisabled();
  await text.fill('어떤 방법으로 의견을 조율했나요?');
  await sheet.getByRole('button', { name: '면접자 A로 변경' }).click();
  await expect(sheet.getByRole('textbox')).toHaveCount(0);
  await sheet.getByRole('button', { name: '면접자 B로 변경' }).click();
  await expect(text).toHaveValue('어떤 방법으로 의견을 조율했나요?');
  await save.click();
  await expect(
    sheet.getByRole('heading', { name: '면접자 B에게 물어볼 질문 1개' }),
  ).toBeVisible();
  await expect(
    sheet.getByText('어떤 방법으로 의견을 조율했나요?'),
  ).toBeVisible();
  const later = [
    '조율할 때 가장 어려웠던 점은 무엇인가요?',
    '다시 한다면 무엇을 바꿀 건가요?',
  ];
  for (const question of later) {
    await add.click();
    await expect(text).toHaveValue('');
    await expect(save).toBeDisabled();
    await text.fill(question);
    await save.click();
    await expect(sheet.getByText(question)).toBeVisible();
  }
  const full = sheet.getByRole('region', {
    name: '면접자 B에게 물어볼 질문 3개',
  });
  await expect(full.getByRole('listitem')).toHaveCount(3);
  await expect(add).toBeDisabled();
  await sheet.getByRole('button', { name: '면접자 A로 변경' }).click();
  await expect(add).toBeEnabled();
  await add.click();
  await text.fill('어떤 데이터를 보완했나요?');
  await save.click();
  await expect(
    sheet.getByRole('heading', { name: '면접자 A에게 물어볼 질문 2개' }),
  ).toBeVisible();
  await expect(
    sheet.getByText('예약 완료율 18%는 어떤 지표로 확인했나요?'),
  ).toBeVisible();
  await sheet.getByRole('button', { name: '면접자 B로 변경' }).click();
  await expect(add).toBeDisabled();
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
