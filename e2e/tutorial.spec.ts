import { expect, type Page, test } from '@playwright/test';
import {
  installFakeMicrophone,
  setFakeMicLevel,
  setFakeMicMode,
} from './support/fakeMicrophone.ts';
import { issueVisitorPass } from './support/reservation.ts';
import { skipTutorial } from './support/signup.ts';
import { disableWebGL } from './support/webgl.ts';

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function startPractice(page: Page) {
  // GPU 유무에 관계없이 자리 앞에서 시작해 Space와 자동 착석을 각각 검증한다.
  await disableWebGL(page);
  await page.goto('/tutorial');
  await button(page, '시작하기').click();
  await expect(page.getByText('남은 시간을 확인해주세요')).toBeVisible();
  await button(page, '다음').click();
  await expect(page.getByText('내 서류를 확인해주세요')).toBeVisible();
  await button(page, '자세히 보기').click();
  await button(page, '대기실로 돌아가기').click();
  await button(page, '다음').click();
  await expect(
    page.getByText('김대리와 예상 질문을 연습해주세요'),
  ).toBeVisible();
  await page.keyboard.press('Space');
  await button(page, '연습하기').click();
  await expect(page.getByText(/남은 연습 시간/)).toBeVisible();
}

test('출입증 첫 입장과 로비 재시작, 건너뛰기 취소와 미완료 복귀', async ({
  page,
}) => {
  await issueVisitorPass(page);
  const entry = page.getByRole('link', { name: '로비로 입장하기' });
  await entry.click();
  await skipTutorial(page);
  await expect(page).toHaveURL('/lobby');
  await page.goto('/signup/pass');
  await expect(entry).toHaveAttribute('href', '/lobby');
  await entry.click();
  await button(page, '튜토리얼').click();
  await button(page, '건너뛰기').click();
  await button(page, '튜토리얼 진행하기').click();
  await button(page, '시작하기').click();
  await button(page, '건너뛰기').click();
  await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
});

test('면접자 연습부터 면접관 질문 전송과 종료까지 진행한다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()))
      errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(String(response.status()));
  });
  await installFakeMicrophone(page);
  await startPractice(page);
  await button(page, '연습 끝내기').click();
  await expect(
    page.getByText('김대리와 연습을 마치면 면접장으로 이동해요.'),
  ).toBeVisible();
  await button(page, '종료하기').click();
  await expect(page.getByText('먼저 자리에 앉아주세요')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByText('간단하게 자기소개 부탁드려요.')).toBeVisible();
  await button(page, '다음').click();
  const mic = button(page, '마이크');
  await mic.click();
  await expect(
    page.getByText('최근에 크게 의견이 달랐던 적이 있나요?'),
  ).toBeVisible();
  await expect(mic).toBeDisabled();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await button(page, '시작하기').click();
  await button(page, '건너뛰기').click();
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  await button(page, '시작하기').click();
  await button(page, '상세보기').click();
  await expect(page.getByText('작성한 질문지')).toBeVisible();
  await button(page, '조용한 고래로 변경').click();
  await expect(button(page, '차분한 수달로 변경')).toBeVisible();
  await button(page, '대기실로 돌아가기').click();
  await button(page, '다음').click();

  const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
  const send = button(page, '질문 보내기');
  const finish = button(page, '면접 종료하기');
  await expect(finish).toBeDisabled();
  await sheet.getByText('차분한 수달').click();
  await sheet.getByRole('tab', { name: '개별 질문 3' }).click();
  await expect(send).toBeDisabled();
  await mic.click();
  await send.click();
  await expect(send).toBeDisabled();
  await expect(
    page.getByText(/차분한 수달 · 예약을 시작한 사람/),
  ).toBeVisible();
  await expect(page.getByText('이번엔 직접 질문해보세요')).toBeVisible();
  await sheet.getByText('조용한 고래').click();
  await button(page, '다음 질문').click();
  await sheet
    .getByRole('textbox', { name: '면접 메모' })
    .fill('실험 방식 확인');
  await button(page, '저장').click();
  await sheet.getByRole('tab', { name: '메모' }).click();
  await expect(
    sheet.getByRole('listitem').filter({ hasText: '실험 방식 확인' }),
  ).toBeVisible();
  await expect(send).toBeDisabled();
  await sheet.getByRole('tab', { name: '공통 질문 5' }).click();
  await send.click();
  await finish.click();
  await expect(page.getByText('튜토리얼을 모두 마쳤어요!')).toBeVisible();
  await button(page, '로비 둘러보기').click();
  await expect(page).toHaveURL('/lobby');
  expect(errors).toEqual([]);
});

test('30초 연습과 1분 자동 착석 후 마이크 거부를 복구하고 발화 뒤 무음으로 마친다', async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.clock.install();
  await installFakeMicrophone(page, 'denied');
  await startPractice(page);
  await page.clock.fastForward(30_000);
  await expect(page.getByText('먼저 자리에 앉아주세요')).toBeVisible();
  await page.clock.fastForward(60_000);
  await expect(page.getByText('질문 카드를 잘 봐주세요')).toBeVisible();
  await page.clock.fastForward(3000);
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('마이크 권한이 꺼져 있어요')).toBeVisible();
  await setFakeMicMode(page, 'missing');
  await button(page, '다시 확인하기').click();
  await expect(page.getByText('연결된 마이크가 없어요')).toBeVisible();
  await setFakeMicMode(page, 'granted');
  await button(page, '다시 확인하기').click();
  await expect(page.getByText('이번엔 직접 답해보세요')).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await page.clock.fastForward(2500);
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await setFakeMicLevel(page, 0.8);
  await expect(page.getByText('목소리가 들려요')).toBeVisible();
  await setFakeMicLevel(page, 0);
  await expect(page.getByText('목소리가 들려요')).toBeHidden();
  await page.clock.fastForward(1000);
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('면접자 플로우 완료!')).toBeVisible();
});
