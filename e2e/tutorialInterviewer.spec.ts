import { expect, type Locator, type Page, test } from '@playwright/test';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { disableWebGL } from './support/webgl.ts';

async function openSecondQuestion(
  page: Page,
  muteFirst: boolean,
  chooseCustom = true,
) {
  await disableWebGL(page);
  await installFakeMicrophone(page);
  await page.goto('/tutorial');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const mic = button('마이크');
  const send = button('질문 보내기');
  const next = button('다음');

  await button('면접자 시작하기').click();
  await next.click();
  await next.click();
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  await button('연습하기').click();
  await button('연습 끝내기').click();
  await button('종료하기').click();
  await button('Space 앉기').click();
  await next.click();
  await mic.click();
  await expect(page.getByText('이번엔 직접 면접을 진행해보세요')).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();

  await button('면접관 시작하기').click();
  await button('상세보기').click();
  await button('조용한 고래로 변경').click();
  await button('확인하고 면접장으로 이동').click();
  const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
  const otter = sheet.getByText('차분한 수달', { exact: true });
  const whale = sheet.getByText('조용한 고래', { exact: true });
  const custom = sheet.getByRole('tab', { name: /개별 질문/ });
  await whale.click();
  await otter.click();
  await custom.click();
  await sheet.getByRole('tab', { name: /공통 질문/ }).click();
  await mic.click();
  await send.click();
  if (muteFirst) await mic.click();
  await expect(page.getByText('이번에는 직접 질문해보세요')).toBeVisible();
  if (chooseCustom) await custom.click();
  return { sheet, otter, whale, mic, send, button };
}

function background(element: Locator) {
  return element.evaluate((el) => getComputedStyle(el).backgroundColor);
}

test('질문 2에서 개별 질문의 실제 선택과 전송 가능 상태를 구분한다', async ({
  page,
}) => {
  const { sheet, otter, whale, mic, send, button } = await openSecondQuestion(
    page,
    true,
  );
  const first = sheet.getByRole('radio', { name: '차분한 수달' });
  const second = sheet.getByRole('radio', { name: '조용한 고래' });
  const finish = button('면접 종료하기');
  await expect(first).not.toBeChecked();
  await expect(second).toBeDisabled();
  await expect(mic).toBeDisabled();
  await expect(send).toBeDisabled();
  await expect(finish).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('차분한 수달');
  const unselected = await background(otter);
  const disabled = await background(send);
  const mutedDisabled = await background(mic);
  await otter.click();
  await expect(first).toBeChecked();
  await expect(mic).toBeEnabled();
  await expect(send).toBeEnabled();
  await expect(otter).not.toHaveCSS('background-color', unselected);
  await expect(send).not.toHaveCSS('background-color', disabled);
  await expect(mic).not.toHaveCSS('background-color', mutedDisabled);

  for (let i = 0; i < 3; i++) await button('다음 질문').click();
  await expect(first).toBeDisabled();
  await expect(second).not.toBeChecked();
  await expect(send).toBeDisabled();
  await expect(send).toHaveCSS('background-color', disabled);
  await expect(page.getByRole('status')).toContainText('조용한 고래');
  await whale.click();
  await expect(second).toBeChecked();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await send.click();
  await expect(page.getByRole('status')).toContainText('답변 중');
  await expect(finish).toBeDisabled();
  await finish.click();
  await expect(page.getByText('튜토리얼을 모두 마쳤어요!')).toBeVisible();
});

test('질문 2에서 음소거 후 대상 선택 전에 건너뛰면 확인 창을 거쳐 이어가거나 로비로 나간다', async ({
  page,
}) => {
  const { sheet, mic, send, button } = await openSecondQuestion(page, false);
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(mic).toBeDisabled();
  await expect(send).toBeDisabled();
  await expect(button('면접 종료하기')).toBeDisabled();
  await button('건너뛰기').click();
  const dialog = page.getByRole('dialog', {
    name: '튜토리얼을 모두 건너뛸까요?',
  });
  await expect(dialog).toBeVisible({ timeout: 2000 });
  await dialog.getByRole('button', { name: '튜토리얼 계속 진행하기' }).click();
  await expect(dialog).toBeHidden();
  await expect(sheet).toBeVisible();
  await expect(page.getByRole('status')).toContainText('차분한 수달');
  await button('건너뛰기').click();
  await dialog.getByRole('button', { name: '건너뛰기', exact: true }).click();
  await expect(page).toHaveURL('/lobby');
  await expect(sheet).toHaveCount(0);
});

test('마이크를 끈 뒤 현재 카드 문장을 눌러 면접자 지정, 자유 질문 작성 및 전송을 진행한다', async ({
  page,
}) => {
  const { sheet, mic, send, whale, button } = await openSecondQuestion(
    page,
    false,
    false,
  );
  const notice = page.getByRole('status');
  const question = sheet.getByRole('textbox', { name: '질문', exact: true });
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(notice).toHaveText('이번에는 직접 질문해보세요');
  await expect(send).toBeDisabled();
  await expect(question).toHaveAttribute('readonly', '');
  const originalQuestion = await question.inputValue();
  await question.click();
  await expect(question).toHaveValue(originalQuestion);
  await expect(notice).toHaveText('상단 면접자 이름을 눌러주세요');
  await expect(send).toBeDisabled();
  await whale.click();
  await expect(question).toBeEditable();
  await expect(notice).toHaveText('질문 문장 클릭 → 수정 → 질문 보내기');
  await question.fill('');
  await expect(notice).toHaveText('질문 문장에 내용을 입력하세요');
  await expect(send).toBeDisabled();
  await question.fill('최근에 해결하기 어려웠던 문제는 무엇인가요?');
  await expect(notice).toHaveText('아래 ‘질문 보내기’를 누르세요');
  await expect(send).toBeEnabled();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await send.click();
  await expect(notice).toHaveText('면접자가 답변 중이에요');
  await expect(button('면접 종료하기')).toBeEnabled();
});

test('직접 질문을 읽는 동안 타이머가 지나도 메모를 계속 쓰고 음소거 후 정리한다', async ({
  page,
}) => {
  const { sheet, mic, send, whale, button } = await openSecondQuestion(
    page,
    false,
    false,
  );
  const notice = page.getByRole('status');
  const question = sheet.getByRole('textbox', { name: '질문', exact: true });
  const memo = sheet.getByRole('textbox', { name: '면접 메모' });
  const finish = button('면접 종료하기');
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(
    sheet.locator('[inert]').locator('textarea[aria-label="면접 메모"]'),
  ).toHaveCount(1);
  await question.click();
  await whale.click();
  await expect(memo).toBeEditable();
  await question.fill('어려웠던 협업 경험을 말해주세요.');
  await page.clock.install();
  await send.click();
  await expect(notice).toHaveText('질문을 읽고 마이크를 끄세요');
  await memo.fill('질문을 읽으면서 작성');
  await page.clock.fastForward(5000);
  await expect(memo).toBeEditable();
  await expect(memo).toHaveValue('질문을 읽으면서 작성');
  await expect(finish).toBeDisabled();
  await mic.click();
  await expect(notice).toHaveText('면접자가 답변 중이에요');
  await memo.fill('질문을 읽고 답변까지 메모');
  await page.clock.fastForward(3000);
  await expect(notice).toHaveText('메모를 저장하거나 지워주세요');
  await expect(memo).toHaveValue('질문을 읽고 답변까지 메모');
  await button('저장').click();
  await expect(finish).toBeEnabled();
});
