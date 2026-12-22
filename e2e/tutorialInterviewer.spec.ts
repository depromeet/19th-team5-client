import { expect, type Locator, type Page, test } from '@playwright/test';
import { installFakeMicrophone } from './support/fakeMicrophone.ts';
import { disableWebGL } from './support/webgl.ts';

async function openSecondQuestion(page: Page, muteFirst: boolean) {
  await disableWebGL(page);
  await installFakeMicrophone(page);
  await page.goto('/tutorial');
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const mic = button('마이크');
  const send = button('질문 보내기');
  const next = button('다음');

  await button('시작하기').click();
  await next.click();
  await next.click();
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  await button('연습하기').click();
  await button('연습 끝내기').click();
  await button('종료하기').click();
  await button('Space 앉기').click();
  await next.click();
  await mic.click();
  await expect(page.getByText('이번엔 직접 답해보세요')).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();

  await button('시작하기').click();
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
  await expect(page.getByText('이번엔 직접 질문해보세요')).toBeVisible();
  await custom.click();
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

test('질문 2에서 음소거 후 대상 선택 전에도 건너뛰면 즉시 허브로 돌아간다', async ({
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
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible({
    timeout: 2000,
  });
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText('미완료', { exact: true })).toHaveCount(1);
  await expect(button('시작하기')).toBeFocused();
});
