import { expect, test } from '@playwright/test';

test('추천 질문은 의도 없이도 저장하고, 펼쳐 수정하거나 확인 후 삭제한다', async ({
  page,
}) => {
  const issues: string[] = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      issues.push(message.text());
  });
  await page.goto('/lobby?questionSheet=ui-preview-interviewer');
  const sheet = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await sheet.getByRole('button', { name: '질문 채택' }).first().click();
  const text = sheet.getByRole('textbox', { name: '질문', exact: true });
  const original = await text.inputValue();
  await expect(sheet.getByRole('textbox', { name: '질문 의도' })).toHaveValue(
    '',
  );
  await sheet.getByRole('button', { name: '저장', exact: true }).click();
  await sheet.getByRole('button', { name: original, exact: true }).click();
  await sheet.getByRole('button', { name: '1번 질문 수정' }).click();
  await text.fill('수정한 질문');
  await sheet.getByRole('button', { name: '저장', exact: true }).click();
  await sheet.getByRole('button', { name: '면접자 B 질문 작성하기' }).click();
  await expect(
    sheet.getByRole('region', { name: '면접자 A 서류' }),
  ).toHaveCount(0);
  await sheet.getByRole('button', { name: '면접자 A 질문 작성하기' }).click();
  await sheet.getByRole('button', { name: '수정한 질문', exact: true }).click();
  await sheet.getByRole('button', { name: '1번 질문 삭제' }).click();
  const confirm = page.getByRole('dialog', { name: '질문을 삭제할까요?' });
  await confirm.getByRole('button', { name: '취소' }).click();
  await expect(
    sheet.getByRole('button', { name: '수정한 질문', exact: true }),
  ).toBeVisible();
  await sheet.getByRole('button', { name: '1번 질문 삭제' }).click();
  await confirm.getByRole('button', { name: '삭제하기' }).click();
  await expect(
    sheet.getByRole('list', { name: '작성한 질문 0 / 3' }),
  ).toBeEmpty();
  expect(issues).toEqual([]);
});

test('서류 없는 면접자와 파일 미리보기 오류를 확인하고 작성으로 돌아온다', async ({
  page,
}) => {
  await page.goto('/lobby?questionSheet=ui-preview-interviewer');
  const sheet = page.getByRole('dialog', { name: '면접 준비해볼까요?' });
  await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await sheet.getByRole('button', { name: '열어보기' }).click();
  const file = page.getByRole('dialog', { name: '포트폴리오_2026.pdf' });
  await expect(
    file.getByText('미리보기를 불러올 수 없어요. 서류를 다시 열어 주세요.'),
  ).toBeVisible();
  await file.getByRole('button', { name: '포트폴리오 닫기' }).click();
  await sheet.getByRole('button', { name: '면접자 B 질문 작성하기' }).click();
  await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await expect(
    sheet.getByText('면접자 B가 이력서,포트폴리오를 등록하지 않았어요'),
  ).toBeVisible();
  await expect(sheet.getByRole('button', { name: '질문 채택' })).toHaveCount(0);
  await sheet.getByRole('tab', { name: '자기소개서' }).click();
  await expect(sheet.getByRole('button', { name: '질문 채택' })).toHaveCount(2);
});
