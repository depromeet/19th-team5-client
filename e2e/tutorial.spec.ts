import { expect, type Page, test } from '@playwright/test';
import {
  disconnectFakeMicrophone,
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

async function enterMemberTutorial(page: Page) {
  await issueVisitorPass(page);
  await page.getByRole('link', { name: '로비로 입장하기' }).click();
}

async function startPractice(
  page: Page,
  { touch = false, member = false } = {},
) {
  // GPU 유무에 관계없이 자리 앞에서 시작해 Space와 자동 착석을 각각 검증한다.
  await disableWebGL(page);
  if (member) await enterMemberTutorial(page);
  else await page.goto('/tutorial');
  await button(page, '시작하기').click();
  await expect(page.getByText('남은 시간을 확인해주세요')).toBeVisible();
  await button(page, '다음').click();
  await expect(page.getByText('내 서류를 확인해주세요')).toBeVisible();
  await expect(page.getByText('예시 자기소개서')).toBeVisible();
  await button(page, '자세히 보기').click();
  await expect(page.getByText('연습용 · 읽기 전용')).toBeVisible();
  await expect(page.getByText(/면접관에게 공유됨/)).toHaveCount(0);
  await button(page, '대기실로 돌아가기').click();
  await button(page, '다음').click();
  await expect(
    page.getByText('김대리와 예상 질문을 연습해주세요'),
  ).toBeVisible();
  await expect(
    page.getByLabel(/예시 자기소개서 펼치기 · 확인 전/),
  ).toBeHidden();
  if (touch) await button(page, '김대리에게 말 걸기').tap();
  else await page.keyboard.press('Space');
  await button(page, '연습하기').click();
  await expect(page.getByText(/남은 연습 시간/)).toBeVisible();
  await expect(page.getByLabel('연습 중', { exact: true })).toHaveCount(0);
}

async function expectLobby(page: Page) {
  await expect(page).toHaveURL('/lobby');
  await expect(
    page.getByRole('heading', { name: '로비', exact: true }),
  ).toBeAttached();
  await expect(button(page, '튜토리얼')).toHaveCount(0);
  await expect(page.getByText('튜토리얼 다시 하기')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('출입증 첫 입장에만 튜토리얼이 열리고 건너뛰면 로비로 이동한다', async ({
  page,
}) => {
  await enterMemberTutorial(page);
  const entry = page.getByRole('link', { name: '로비로 입장하기' });
  await button(page, '전체 건너뛰기').click();
  await button(page, '계속하기').click();
  await button(page, '시작하기').click();
  await button(page, '연습 중단').click();
  await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
  await skipTutorial(page);
  await expectLobby(page);
  await page.goto('/signup/pass');
  await expect(entry).toHaveAttribute('href', '/lobby');
  await entry.click();
  await expectLobby(page);
});

test('비회원이 연습을 건너뛰면 로비 투어 없이 비회원 메뉴가 유지된다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto('/tutorial');
  await button(page, '전체 건너뛰기').click();
  const dialog = page.getByRole('dialog', {
    name: '튜토리얼을 모두 건너뛸까요?',
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText('로비에서');
  await button(page, '전체 건너뛰기').click();
  await expectLobby(page);
  await expect(button(page, '로그인')).toBeVisible();
  await expect(button(page, '면접방 예약')).toHaveCount(0);
  await page.reload();
  await expectLobby(page);
  await expect(button(page, '로그인')).toBeVisible();
  await expect(button(page, '면접방 예약')).toHaveCount(0);
});

test('회원은 키오스크 앞 Space로 예약 안내를 보고 종료 후에도 예약할 수 있다', async ({
  page,
}) => {
  // 3D 대체 화면에서는 처음부터 키오스크 앞에 있다.
  await disableWebGL(page);
  await enterMemberTutorial(page);
  await button(page, '전체 건너뛰기').click();
  await button(page, '전체 건너뛰기').click();
  const tour = page.getByRole('dialog');
  await expect(tour).toContainText('Space를 누르면');
  await expect(page.getByText('튜토리얼 다시 하기')).toHaveCount(0);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await expect(tour).toHaveAccessibleName('면접방 예약');
  await expect(page).toHaveURL('/lobby');
  await page.keyboard.press('Escape');
  await expectLobby(page);
  await expect(button(page, '면접방 예약')).toBeVisible();
  await page.reload();
  await expectLobby(page);
  await button(page, '면접방 예약').click();
  await expect(page).toHaveURL('/reservations');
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
  await startPractice(page, { member: true });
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
  await expect(mic).toBeEnabled();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await button(page, '시작하기').click();
  await button(page, '연습 중단').click();
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  await button(page, '시작하기').click();
  await expect(page.getByText('사전 질문을 확인해주세요')).toBeVisible();
  await page.reload();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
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
  const choose = button(page, '이 질문 선택');
  const custom = sheet.getByRole('tab', { name: /개별 질문/ });
  const memo = sheet.getByRole('textbox', { name: '면접 메모' });
  const memoTab = sheet.getByRole('tab', { name: '메모' });
  const edit = sheet.getByRole('textbox', { name: '질문', exact: true });
  await expect(custom).toHaveText('개별 질문 3');
  await custom.click();
  await button(page, '다음 질문').click();
  await expect(sheet.getByText(/A\/B 테스트 결과/)).toBeVisible();
  await button(page, '이전 질문').click();
  await expect(send).toHaveCount(0);
  await choose.click();
  await expect(edit).toHaveValue('예약 완료율 18%는 어떤 지표로 확인했나요?');
  await edit.fill('예약 완료율을 어떤 기준으로 측정했나요?');
  await button(page, '다시 고르기').click();
  await choose.click();
  await expect(edit).toHaveValue('예약 완료율을 어떤 기준으로 측정했나요?');
  await button(page, '원문 복원').click();
  await expect(edit).toHaveValue('예약 완료율 18%는 어떤 지표로 확인했나요?');
  await expect(send).toBeDisabled();
  await mic.click();
  await send.click();
  await expect(send).toBeDisabled();
  await expect(
    page.getByRole('status').filter({ hasText: '차분한 수달' }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: '차분한 수달' })
      .getByRole('img', { name: '마이크 켜짐' }),
  ).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await memo.fill('첫 답변의 지표 확인');
  await expect(button(page, '저장 없이 계속')).toBeVisible();
  await button(page, '저장').click();
  await expect(page.getByText(/면접자를 먼저 골라주세요/)).toBeVisible();
  await expect(custom).toBeDisabled();
  await expect(choose).toBeDisabled();
  await button(page, '내 예약으로 나가기').click();
  await expect(page.getByText(/나만 내 예약으로 돌아가요/)).toBeVisible();
  await button(page, '계속하기').click();
  await sheet.getByText('차분한 수달').click();
  await memoTab.click();
  await expect(sheet.getByRole('listitem')).toContainText(
    '첫 답변의 지표 확인',
  );
  await custom.click();
  await choose.click();
  await sheet.getByText('조용한 고래').click();
  await expect(custom).toHaveText('개별 질문 2');
  await expect(page.getByText('보낼 질문을 선택해주세요')).toBeVisible();
  await expect(edit).toHaveCount(0);
  await button(page, '다음 질문').click();
  await memo.fill('실험 방식 확인');
  await button(page, '저장').click();
  await memoTab.click();
  await expect(memo).toHaveValue('');
  await memo.fill('후속 질문 준비');
  await button(page, '저장').click();
  await expect(memo).toHaveValue('');
  await expect(sheet.getByRole('listitem')).toHaveCount(2);
  await expect(
    sheet.getByRole('listitem').filter({ hasText: '자유 메모 1' }),
  ).toContainText('후속 질문 준비');
  await expect(
    sheet.getByRole('listitem').filter({ hasText: '실험 방식 확인' }),
  ).toBeVisible();
  await expect(choose).toBeDisabled();
  await sheet.getByRole('tab', { name: '공통 질문 5' }).click();
  await choose.click();
  await button(page, '다시 고르기').click();
  await button(page, '다음 질문').click();
  await choose.click();
  await edit.fill('  ');
  await expect(send).toBeDisabled();
  const personalized = '이번 프로젝트에서 맡은 역할이 무엇인가요?';
  await edit.fill(personalized);
  await sheet.getByText('차분한 수달').click();
  await expect(send).toHaveCount(0);
  await choose.click();
  await expect(edit).toHaveValue(
    '팀 프로젝트에서 맡은 역할과 기여한 성과는 무엇인가요?',
  );
  await sheet.getByText('조용한 고래').click();
  await choose.click();
  await expect(edit).toHaveValue(personalized);
  await expect(
    sheet.getByText('조용한 고래에게', { exact: true }),
  ).toBeVisible();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await disconnectFakeMicrophone(page);
  await button(page, '음소거로 계속하기').click();
  await expect(edit).toHaveValue(personalized);
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await send.click();
  await expect(
    page.getByText('조용한 고래에게 수정한 질문을 보냈어요'),
  ).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(finish).toBeEnabled();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(mic).toBeDisabled();
  await finish.click();
  await expect(page.getByText('튜토리얼을 모두 마쳤어요!')).toBeVisible();
  await expect(page.getByRole('dialog')).not.toContainText('로비에서');
  await page.reload();
  await button(page, '로비 둘러보기').click();
  const tour = page.getByRole('dialog');
  for (const title of [
    '방향키로 이동해 보세요',
    '면접방 예약',
    '예약한 면접 확인',
  ]) {
    await expect(tour).toHaveAccessibleName(title);
    await expect(button(page, '건너뛰기')).toBeVisible();
    await button(page, '다음').click();
  }
  await expect(tour).toHaveAccessibleName('월드챗');
  await expect(button(page, '건너뛰기')).toHaveCount(0);
  await button(page, '시작하기').click();
  await expectLobby(page);
  await page.reload();
  await expectLobby(page);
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
  await page.clock.fastForward(4000);
  await expect(page.getByText('질문 카드를 잘 봐주세요')).toBeVisible();
  await button(page, '다음').click();
  await expect(page.getByText('마이크를 켜보세요')).toBeVisible();
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('마이크 권한이 꺼져 있어요')).toBeVisible();
  await setFakeMicMode(page, 'missing');
  await button(page, '다시 확인하기').click();
  await expect(page.getByText('연결된 마이크가 없어요')).toBeVisible();
  await setFakeMicMode(page, 'granted');
  await button(page, '다시 확인하기').click();
  await expect(page.getByText('마이크를 켜고 답해주세요')).toBeVisible();
  await mic.click();
  await expect(page.getByText('목소리를 기다리고 있어요')).toBeVisible();
  await expect(page.getByText('마이크를 끄면 답변이 끝나요')).toBeVisible();
  await page.clock.fastForward(3500);
  await button(page, '질문 다시 보기').click();
  await expect(
    page.getByText('최근에 크게 의견이 달랐던 적이 있나요?'),
  ).toBeVisible();
  await button(page, '질문 닫기').click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await setFakeMicLevel(page, 0.8);
  await expect(page.getByText('목소리가 들려요')).toBeVisible();
  await setFakeMicLevel(page, 0);
  await expect(page.getByText('2초 동안 조용하면 종료돼요')).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('면접자 플로우 완료!')).toBeVisible();
});

test('김대리 연습 종료를 결정하는 동안 타이머를 멈추고 남은 시간부터 이어간다', async ({
  page,
}) => {
  await page.clock.install();
  await startPractice(page);
  await page.clock.fastForward(20_000);
  await button(page, '연습 끝내기').click();
  await page.clock.fastForward(15_000);
  await button(page, '계속 연습하기').click();
  await page.clock.fastForward(4000);
  await expect(page.getByText(/남은 연습 시간/)).toBeVisible();
  await page.clock.fastForward(6000);
  await expect(page.getByText('먼저 자리에 앉아주세요')).toBeVisible();
});

test('발화 중이나 무음 중에 마이크가 바뀌면 새 입력을 기다린다', async ({
  page,
}) => {
  await page.clock.install();
  await installFakeMicrophone(page);
  await startPractice(page);
  await page.clock.fastForward(30_000);
  await expect(page.getByText('먼저 자리에 앉아주세요')).toBeVisible();
  await page.keyboard.press('Space');
  await button(page, '다음').click();
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('마이크를 켜고 답해주세요')).toBeVisible();
  await mic.click();
  for (const duringSilence of [false, true]) {
    await setFakeMicLevel(page, 0.8);
    await expect(page.getByText('목소리가 들려요')).toBeVisible();
    if (duringSilence) {
      await setFakeMicLevel(page, 0);
      await expect(page.getByText('2초 동안 조용하면 종료돼요')).toBeVisible();
    }
    await disconnectFakeMicrophone(page);
    await expect(page.getByText('연결된 마이크가 없어요')).toBeVisible();
    await button(page, '다시 확인하기').click();
    await expect(page.getByText('목소리를 기다리고 있어요')).toBeVisible();
    await page.clock.fastForward(3000);
    await expect(page.getByText('목소리를 기다리고 있어요')).toBeVisible();
  }
  await mic.click();
  await expect(page.getByText('면접자 플로우 완료!')).toBeVisible();
});

test.describe('터치 기기', () => {
  test.use({
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
  });

  test('작은 화면에서 면접 안내와 로비 예약 카드가 가려지지 않는다', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await installFakeMicrophone(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await startPractice(page, { touch: true, member: true });
    await button(page, '연습 끝내기').tap();
    await button(page, '종료하기').tap();
    await button(page, '바로 앉기').tap();

    async function expectGuide(title: string) {
      const guide = page.getByRole('complementary').filter({ hasText: title });
      await expect(guide).toBeInViewport({ ratio: 1 });
      const bar = page
        .locator('header')
        .filter({ has: button(page, '연습 중단') });
      const headerBottom = await bar.evaluate(
        (el) => el.getBoundingClientRect().bottom,
      );
      expect(
        await guide.evaluate((el) => el.getBoundingClientRect().top),
      ).toBeGreaterThanOrEqual(headerBottom);
    }

    await expectGuide('질문 카드를 잘 봐주세요');
    await page.setViewportSize({ width: 568, height: 320 });
    await expectGuide('질문 카드를 잘 봐주세요');
    await button(page, '다음').tap();
    await button(page, '마이크').tap();
    await expect(page.getByText('마이크를 켜고 답해주세요')).toBeVisible();
    await button(page, '마이크').tap();
    const hint = page.getByText('마이크를 끄면 답변이 끝나요');
    await expect(hint).toBeVisible();
    const question = page.getByText('최근에 크게 의견이 달랐던 적이 있나요?');
    expect(
      await question.evaluate((el) => el.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(
      await hint.evaluate((el) => el.getBoundingClientRect().top),
    );
    await button(page, '마이크').tap();
    await page.setViewportSize({ width: 320, height: 568 });
    await button(page, '시작하기').tap();
    await button(page, '다음').tap();
    const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
    await sheet.getByText('차분한 수달').tap();
    await button(page, '이 질문 선택').tap();
    await expectGuide('마이크를 켜고 질문을 읽어주세요');
    await button(page, '마이크').tap();
    await button(page, '질문 보내기').tap();
    await sheet.getByText('조용한 고래').tap();
    await button(page, '이 질문 선택').tap();
    await button(page, '질문 보내기').tap();
    await expectGuide('면접 종료하기를 눌러주세요');
    await button(page, '면접 종료하기').tap();
    await button(page, '로비 둘러보기').tap();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('로비를 둘러보세요');
    await expect(dialog).not.toContainText(/방향키|Space/);
    await button(page, '다음').tap();
    await button(page, '다음').tap();
    await page.setViewportSize({ width: 667, height: 375 });
    await expect(dialog).toHaveAccessibleName('예약한 면접 확인');
    const card = page.getByRole('complementary', {
      name: '예약된 면접이 없습니다',
    });
    await expect(card).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => {
        const guide = await dialog.boundingBox();
        const target = await card.boundingBox();
        return guide && target && guide.x + guide.width <= target.x;
      })
      .toBe(true);
    await button(page, '다음').tap();
    await button(page, '시작하기').tap();
    await expectLobby(page);
    await expect(button(page, '면접방 예약')).toBeVisible();
  });

  test('이동 키 없이 대화하고 착석한 뒤 권한 안내에서 연습을 중단한다', async ({
    page,
  }) => {
    await installFakeMicrophone(page, 'denied');
    await startPractice(page, { touch: true });
    await button(page, '연습 끝내기').tap();
    await button(page, '종료하기').tap();
    await button(page, '바로 앉기').tap();
    await button(page, '다음').tap();
    await button(page, '마이크').tap();
    const dialog = page.getByRole('dialog', {
      name: '마이크 권한이 꺼져 있어요',
    });
    await dialog.getByRole('button', { name: '연습 중단' }).tap();
    await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
  });
});
