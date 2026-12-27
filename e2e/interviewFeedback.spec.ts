import { expect, test } from '@playwright/test';

test('받은 평가는 직접 열어 조회할 수 있고 작성 시간을 시작하지 않는다', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/received-review');
  await expect(
    page.getByRole('heading', { name: '수고했어요! 결과를 확인해요' }),
  ).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  const menu = page.getByRole('navigation', { name: '주 메뉴' });
  await expect(menu.getByRole('link', { name: '로비' })).toHaveAttribute(
    'href',
    '/lobby',
  );
  await expect(
    page.getByRole('link', { name: '로비로 돌아가기' }),
  ).toHaveAttribute('href', '/lobby');
  await expect(
    page.getByRole('link', { name: '다른 면접 예약' }),
  ).toHaveAttribute('href', '/reservations');
  await expect(page.getByText('11.20 (금) 14:00 · 면접자')).toBeVisible();
  await expect(page.getByText('레벨', { exact: true })).toHaveCount(0);

  // 면접관별 탭: 키워드와 한 줄 평이 면접관마다 바뀐다(EVL-03).
  const first = page.getByRole('tab', { name: '면접관 1' });
  const second = page.getByRole('tab', { name: '면접관 2' });
  await expect(first).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel');
  await expect(panel.getByText('구체적인 사례')).toBeVisible();
  await expect(panel.getByText('근거가 부족해요')).toBeVisible();
  await expect(panel.getByRole('heading', { name: '한 줄 평' })).toBeVisible();
  await expect(panel.getByText('단단한 곰')).toBeVisible();
  await expect(
    panel.getByText(/사례가 구체적이라 이해가 쉬웠어요/),
  ).toBeVisible();
  const like = panel.getByRole('button', { name: '좋아요 보내기' });
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');

  await second.click();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  // 한 줄 평이 없으면 면접관과 좋아요만 보여 준다.
  await expect(
    panel.getByRole('heading', { name: '면접관 평가' }),
  ).toBeVisible();
  await expect(panel.getByText('차분한 수달')).toBeVisible();
  await expect(panel.getByText('논리적인 답변')).toBeVisible();
  await expect(panel.getByText('없어요', { exact: true })).toBeVisible();
  await expect(panel.getByText('구체적인 사례')).toHaveCount(0);
  await expect(panel.getByText(/사례가 구체적이라/)).toHaveCount(0);
  await expect(
    panel.getByRole('button', { name: '좋아요 보내기' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await first.click();
  await expect(
    panel.getByRole('button', { name: '좋아요 보내기' }),
  ).toHaveAttribute('aria-pressed', 'true');

  const questions = page.getByRole('list').filter({ hasText: 'Q1.' });
  await expect(questions.getByRole('listitem')).toHaveText([
    'Q1. 다른 사람에게 도움을 받아 성과를 낸 경험이 있나요?',
    'Q2. 팀원과 의견이 달랐을 때 어떻게 조율했나요?',
    'Q3. 팀의 성과에 어떤 기여를 했나요?',
  ]);
  await page.clock.fastForward(6 * 60_000);
  await page.goto('/write-review');
  await expect(page.getByRole('textbox')).toBeEditable();
  await expect(page.getByRole('timer')).toBeVisible();
});

test('좁은 화면에서 제출 시 첫 누락 항목으로 이동한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/write-review');
  const submit = page.getByRole('button', { name: '제출하기' });
  await page.getByText('구체적인 사례', { exact: true }).click();
  await submit.click();
  await expect(
    page.getByRole('checkbox', { name: '답변이 길어요' }),
  ).toBeFocused();
  await expect(page.getByRole('alert')).toBeInViewport();
  await page.getByText('없어요', { exact: true }).click();
  await submit.click();
  await expect(
    page.getByRole('dialog', { name: '면접자 A 평가를 제출했어요' }),
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: '면접자 A' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('키보드로 평가 탭을 이동해도 면접자별 미저장 입력을 유지한다', async ({
  page,
}) => {
  await page.goto('/write-review');
  const first = page.getByRole('tab', { name: '면접자 A' });
  const second = page.getByRole('tab', { name: '면접자 B' });
  const comment = page.getByRole('textbox');
  await comment.fill('첫 번째 면접자');
  await first.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(comment).toBeEmpty();
  await comment.fill('두 번째 면접자');
  await second.focus();
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await expect(second).toHaveAttribute('tabindex', '-1');
  await expect(comment).toHaveValue('첫 번째 면접자');
  await page.keyboard.press('End');
  await expect(second).toBeFocused();
  await expect(comment).toHaveValue('두 번째 면접자');
});

test('필수 키워드와 한 줄 평을 로컬에서 검사하고 임시 저장한다', async ({
  page,
}) => {
  await page.goto('/write-review');
  const submit = page.getByRole('button', { name: '제출하기' });
  const comment = page.getByLabel('한 줄 평 (선택)');
  await submit.click();
  await expect(page.getByText('1개 이상 선택해주세요.')).toHaveCount(2);
  await page.getByText('구체적인 사례', { exact: true }).click();
  await page.getByText('근거가 부족해요', { exact: true }).click();
  await page.getByText('없어요', { exact: true }).click();
  await expect(page.getByLabel('근거가 부족해요')).not.toBeChecked();
  await comment.fill('가'.repeat(101));
  await expect(
    page.getByText('한 줄 평은 100자 이내로 작성해주세요.'),
  ).toBeVisible();
  await expect(submit).toBeDisabled();
  for (const word of ['시발', '바보멍청이똥개']) {
    await comment.fill(word);
    await expect(comment).toHaveAttribute('aria-invalid', 'true');
    await expect(submit).toBeDisabled();
  }
  const savedDraft = '구체적으로 설명해 주셔서 좋았어요.';
  await comment.fill(savedDraft);
  await submit.click();
  const submitted = page.getByRole('dialog', {
    name: '면접자 A 평가를 제출했어요',
  });
  await expect(submitted).toContainText('아직 면접자 B 평가가 남았어요');
  // 계속 작성하면 아직 제출하지 않은 면접자로 옮긴다.
  await submitted.getByRole('button', { name: '계속 작성하기' }).click();
  await expect(submitted).toBeHidden();
  await expect(page.getByRole('tab', { name: '면접자 B' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(comment).toBeEditable();
  await page.getByRole('button', { name: '임시 저장' }).click();
  await expect(page.getByText('임시 저장했어요.')).toBeVisible();
  await page.reload();
  await expect(comment).toHaveValue(savedDraft);
  await expect(comment).toBeEditable();
  await expect(page.getByRole('timer')).toBeVisible();
});

test('임시 저장과 이탈 확인은 면접자별 입력을 보존한다', async ({ page }) => {
  await page.goto('/write-review');
  const comment = page.getByLabel('한 줄 평 (선택)');
  await comment.fill('첫 번째 면접자의 의견');
  await page.getByRole('button', { name: '임시 저장' }).click();
  await page.reload();
  await expect(comment).toHaveValue('첫 번째 면접자의 의견');
  await page.getByRole('tab', { name: '면접자 B' }).click();
  await comment.fill('두 번째 면접자의 의견');
  await page.getByRole('link', { name: 'MOING 홈' }).click();
  const dialog = page.getByRole('dialog', { name: /평가 작성을 나갈까요/ });
  await dialog.getByRole('button', { name: '계속 작성하기' }).click();
  await expect(comment).toHaveValue('두 번째 면접자의 의견');
  await page.getByRole('link', { name: 'MOING 홈' }).click();
  await dialog.getByRole('button', { name: '나가기' }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(page).toHaveURL('/write-review');
  await expect(comment).toHaveValue('첫 번째 면접자의 의견');
  await page.getByRole('tab', { name: '면접자 B' }).click();
  await expect(comment).toHaveValue('두 번째 면접자의 의견');
});

test('새로고침과 이탈 팝업이 마감 시간을 연장하지 않는다', async ({ page }) => {
  await page.clock.install();
  await page.goto('/write-review');
  await expect(page.getByRole('timer')).toBeVisible();
  await page.clock.fastForward(240_000);
  await page.reload();
  await expect(page.getByRole('timer')).toContainText(/0[01]:/);
  await page.getByRole('link', { name: 'MOING 홈' }).click();
  await expect(
    page.getByRole('dialog', { name: /평가 작성을 나갈까요/ }),
  ).toBeVisible();
  await page.clock.fastForward(61_000);
  const expired = page.getByRole('dialog', { name: /시간이 종료/ });
  await expect(expired).toBeVisible();
  await expired.getByRole('button', { name: '확인' }).click();
  await expect(expired).not.toBeVisible();
  await expect(page).toHaveURL('/write-review');
  await expect(page.getByRole('button', { name: '제출하기' })).toBeDisabled();
  await expect(page.getByLabel('한 줄 평 (선택)')).toBeDisabled();
  await page.reload();
  await expect(expired).toBeVisible();
});

test('모든 면접자를 제출하면 이탈 확인 없이 로비로 돌아간다', async ({
  page,
}) => {
  await page.goto('/write-review');
  for (const label of ['면접자 A', '면접자 B']) {
    await page.getByRole('tab', { name: label }).click();
    await page.getByText('구체적인 사례', { exact: true }).click();
    await page.getByText('없어요', { exact: true }).click();
    await page.getByRole('button', { name: '제출하기' }).click();
    const submitted = page.getByRole('dialog', {
      name: `${label} 평가를 제출했어요`,
    });
    await expect(submitted).toBeVisible();
    if (label === '면접자 A') {
      await submitted.getByRole('button', { name: '계속 작성하기' }).click();
      continue;
    }
    await expect(submitted).toContainText('모든 면접자의 평가를 제출했어요');
    await submitted.getByRole('button', { name: '로비로 돌아가기' }).click();
  }
  await expect(page).toHaveURL('/lobby');
});
