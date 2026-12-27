import { expect, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { enterWaitingRoom, finishMicTest } from '../support/waitingRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

test('면접관은 마이크 체크 이후 대기실에서만 질문을 작성하고 조회한다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await enterWaitingRoom(page, 'interviewer');
  await expect(
    page.getByRole('button', { name: '사전질문을 작성해 주세요' }),
  ).toHaveCount(0);
  await finishMicTest(page);
  await page.getByRole('button', { name: '사전질문을 작성해 주세요' }).click();
  const editor = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await expect(editor.getByRole('tabpanel').locator('img')).toHaveAttribute(
    'src',
    '/images/signup/girlProfile.png',
  );
  await expect(
    editor
      .getByRole('button', { name: '면접자 B 질문 작성하기' })
      .locator('img'),
  ).toHaveAttribute('src', '/images/signup/boyProfile.png');
  await editor
    .getByRole('button', { name: '+ 서류를 읽으며 질문 만들기' })
    .click();
  await editor
    .getByRole('textbox', { name: '질문', exact: true })
    .fill('예약 완료율 18%는 어떤 지표로 확인했나요?');
  await editor
    .getByRole('textbox', { name: '질문 의도' })
    .fill('성과를 숫자로 검증하는 습관이 있는지 보고 싶어요');
  await editor.getByRole('button', { name: '저장', exact: true }).click();
  await editor.getByRole('button', { name: '대기실로 돌아가기' }).click();
  await page
    .getByRole('dialog', { name: '작성한 질문은 저장돼요' })
    .getByRole('button', { name: '대기실로 돌아가기' })
    .click();
  await expect(editor).toBeHidden();
  await page.getByRole('button', { name: '내 사전 질문 펼치기' }).click();
  const card = page.getByRole('complementary', { name: '작성한 질문 1개' });
  await expect(card).toContainText(
    '면접 시작 전까지 사전 질문을 작성해 주세요',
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
