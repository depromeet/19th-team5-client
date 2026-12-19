import { expect, type Locator, type Page, test } from '@playwright/test';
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

async function expectPulse(target: Locator) {
  await expect(target).toBeEnabled();
  await expect(target).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      target.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          style.animationName !== 'none' &&
          style.boxShadow !== 'none' &&
          getComputedStyle(element, '::after').animationName !== 'none'
        );
      }),
    )
    .toBe(true);
}

async function expectCoach(page: Page, title: string, position: string) {
  const card = page
    .getByRole('complementary', { name: /연습 안내/ })
    .filter({ has: page.getByRole('heading', { name: title }) });
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(card).toContainText(position);
  await expect(card.getByText(/단계 중 .*단계/)).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(0);
  await expect(
    page.getByRole('complementary', { name: /연습 안내/ }),
  ).toHaveCount(1);
}

async function confirmStop(page: Page) {
  await button(page, '연습 중단').click();
  await page
    .getByRole('dialog', { name: '연습을 중단할까요?' })
    .getByRole('button', { name: '연습 중단' })
    .click();
}

async function openQuestions(page: Page) {
  const open = page.getByRole('button', { name: /예시 사전 질문 펼치기/ });
  await expectPulse(open);
  await open.click();
  await expectCoach(page, '사전 질문을 확인해주세요', '1 / 1');
  await expectPulse(button(page, '상세보기'));
  await button(page, '상세보기').click();
  await expect(button(page, '대기실로 돌아가기')).toHaveCount(0);
  await expectPulse(button(page, '확인하고 면접장으로 이동'));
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
  const start = button(page, '시작하기');
  await expect(start).toBeFocused();
  await expectPulse(start);
  await start.click();
  await expect(page.getByText(/대기실은 면접 시작 10분 전에/)).toContainText(
    '상단 타이머에서 남은 시간을 확인',
  );
  await expect(page.getByRole('timer')).toContainText('면접 시작까지');
  await expect(button(page, '다음')).toHaveCount(0);
  if (!touch) await expectCoach(page, '남은 시간을 확인해주세요', '1 / 3');
  const resume = page.getByRole('button', { name: /예시 자기소개서 펼치기/ });
  await expectPulse(resume);
  await resume.click();
  if (!touch) await expectCoach(page, '내 서류를 확인해주세요', '2 / 3');
  await expectPulse(button(page, '자세히 보기'));
  await expect(
    page.getByText(/면접관이 보는 내 자기소개서와 경험을 확인/),
  ).toBeVisible();
  await expect(page.getByText('예시 자기소개서')).toBeVisible();
  await button(page, '자세히 보기').click();
  await expect(page.getByText('연습용 · 읽기 전용')).toBeVisible();
  await expect(page.getByText(/면접관에게 공유됨/)).toHaveCount(0);
  await expectPulse(button(page, '대기실로 돌아가기'));
  await expect(button(page, '연습 중단')).toHaveCount(0);
  await button(page, '대기실로 돌아가기').click();
  await expect(
    page.getByText('김대리와 예상 질문을 연습해주세요'),
  ).toBeVisible();
  await expect(
    page.getByLabel(/예시 자기소개서 펼치기 · 확인 전/),
  ).toBeHidden();
  await expectPulse(page.getByRole('button', { name: /김대리에게 말 걸기/ }));
  if (!touch)
    await expectCoach(page, '김대리와 예상 질문을 연습해주세요', '3 / 3');
  if (touch) await button(page, '김대리에게 말 걸기').tap();
  else await page.keyboard.press('Space');
  await expectPulse(button(page, '연습하기'));
  await expect(button(page, '다음 질문')).toHaveCount(0);
  await button(page, '모범답안 보기').click();
  await button(page, '연습하기').click();
  await expect(button(page, '모범답안 보기')).toBeVisible();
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
  await confirmStop(page);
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
  await expect(dialog).toContainText(
    '튜토리얼은 로비에서 언제든 다시 할 수 있어요.',
  );
  await button(page, '전체 건너뛰기').click();
  await expectLobby(page);
  await expect(button(page, '로그인')).toBeVisible();
  await expect(button(page, '면접방 예약')).toHaveCount(0);
  await page.reload();
  await expectLobby(page);
  await expect(button(page, '로그인')).toBeVisible();
  await expect(button(page, '면접방 예약')).toHaveCount(0);
});

test('회원은 건너뛴 직후 키오스크와 예약 버튼을 사용할 수 있다', async ({
  page,
}) => {
  // 3D 대체 화면에서는 처음부터 키오스크 앞에 있다.
  await disableWebGL(page);
  await enterMemberTutorial(page);
  await button(page, '전체 건너뛰기').click();
  await button(page, '전체 건너뛰기').click();
  await expectLobby(page);
  await expect(button(page, '면접방 예약')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page).toHaveURL('/reservations');
  await page.goBack();
  await page.reload();
  await expectLobby(page);
  await button(page, '면접방 예약').click();
  await expect(page).toHaveURL('/reservations');
});

test('창 크기를 바꿔도 자기소개서 두 탭이 화면 전체를 덮고 돌아가기 버튼이 보인다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto('/tutorial');
  await button(page, '시작하기').click();
  const open = page.getByRole('button', { name: /예시 자기소개서 펼치기/ });
  await open.click();
  await button(page, '예시 자기소개서 접기').click();
  await expectPulse(open);
  await open.click();
  const sizes = [
    { width: 1024, height: 600 },
    { width: 1280, height: 560 },
    { width: 1600, height: 930 },
    { width: 1601, height: 930 },
    { width: 1799, height: 930 },
    { width: 1920, height: 1080 },
  ];
  const detail = button(page, '자세히 보기');
  for (const size of sizes) {
    await page.setViewportSize(size);
    await expectPulse(detail);
    await expectCoach(page, '내 서류를 확인해주세요', '2 / 3');
    await expect
      .poll(async () => {
        const guide = await page
          .getByRole('complementary', { name: '면접자 연습 안내' })
          .boundingBox();
        const clock = await page.getByRole('timer').boundingBox();
        return (
          guide &&
          clock &&
          (guide.x >= clock.x + clock.width ||
            guide.y >= clock.y + clock.height)
        );
      })
      .toBe(true);
    await expect(page.getByText('잠시 면접 대기 중입니다')).toBeInViewport({
      ratio: 1,
    });
    await expect(page.getByText('Q1. 지원 동기')).toBeInViewport({ ratio: 1 });
  }
  await detail.click();
  const dialog = page.getByRole('dialog', { name: '예시 자기소개서' });
  const back = button(page, '대기실로 돌아가기');
  await expect(
    page.locator('header').filter({ hasText: '연습 중단' }),
  ).toHaveCount(0);
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const name of ['자기소개서', '이력 · 포트폴리오']) {
      await dialog.getByRole('tab', { name, exact: true }).click();
      await expect(dialog).toBeInViewport({ ratio: 1 });
      expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...size });
      await expectPulse(back);
    }
  }
  await expect(dialog.getByText('좌석 예약 서비스 리디자인')).toBeVisible();
  await expect(dialog.getByText(/\.pdf/i)).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(back).toHaveCSS('animation-name', 'none');
  await expect(back).not.toHaveCSS('box-shadow', 'none');
  await page.keyboard.press('Escape');
  await expect(
    page.getByText('김대리와 예상 질문을 연습해주세요'),
  ).toBeVisible();
  await expect(button(page, '연습 중단')).toBeVisible();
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
  await expectCoach(page, '먼저 자리에 앉아주세요', '1 / 3');
  await expectPulse(button(page, 'Space 앉기'));
  await page.keyboard.press('Space');
  await expect(page.getByText('간단하게 자기소개 부탁드려요.')).toBeVisible();
  const mic = button(page, '마이크');
  await expect(mic).toBeDisabled();
  await expect(button(page, '질문 닫기')).toBeDisabled();
  await expectCoach(page, '질문 카드를 잘 봐주세요', '2 / 3');
  await expectPulse(mic);
  await expectCoach(page, '마이크를 켜보세요', '3 / 3');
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
  await confirmStop(page);
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  await button(page, '시작하기').click();
  await expect(page.getByText(/사전 질문을 확인해주세요/)).toBeVisible();
  await page.reload();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  await button(page, '시작하기').click();
  await openQuestions(page);
  await expect(page.getByText('작성한 질문지')).toBeVisible();
  await button(page, '조용한 고래로 변경').click();
  await expect(button(page, '차분한 수달로 변경')).toBeVisible();
  await button(page, '확인하고 면접장으로 이동').click();

  const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
  const send = button(page, '질문 보내기');
  const finish = button(page, '면접 종료하기');
  await expect(finish).toBeDisabled();
  await expectCoach(page, '질문할 면접자를 골라주세요', '1 / 3');
  for (const name of ['차분한 수달', '조용한 고래']) {
    await expectPulse(sheet.getByText(name, { exact: true }));
  }
  await expect(mic).toBeDisabled();
  await expect(sheet.getByRole('button', { name: '다음 질문' })).toHaveCount(0);
  const otter = sheet.getByText('차분한 수달', { exact: true });
  const whale = sheet.getByText('조용한 고래', { exact: true });
  const common = sheet.getByRole('tab', { name: '공통 질문 5' });
  const custom = sheet.getByRole('tab', { name: /개별 질문/ });
  const free = sheet.getByRole('tab', { name: '자유 질문' });
  const memo = sheet.getByRole('textbox', { name: '면접 메모' });
  const memoTab = sheet.getByRole('tab', { name: '메모' });
  const edit = sheet.getByRole('textbox', { name: '질문', exact: true });
  const progress = page
    .getByLabel('연습 진행 단계')
    .locator('[aria-current=step]');
  await expect(progress).toHaveText('질문 1');
  await expect(button(page, '이 질문 선택')).toHaveCount(0);
  for (const tab of [common, custom, free]) await expect(tab).toBeDisabled();
  await whale.click();
  await expect(custom).toHaveText('개별 질문 2');
  await otter.click();
  await expect(custom).toHaveText('개별 질문 3');
  await expectCoach(page, '질문 카드를 골라주세요', '2 / 3');
  for (const tab of [common, custom, free]) await expectPulse(tab);
  await free.click();
  await expect(edit).toHaveValue('');
  await edit.fill('  ');
  await expect(send).toBeDisabled();
  await edit.fill('하루 중 가장 집중이 잘 되는 시간은 언제인가요?');
  await expectPulse(mic);
  await custom.click();
  await expect(edit).toHaveValue('예약 완료율 18%는 어떤 지표로 확인했나요?');
  await button(page, '다음 질문').click();
  await expect(edit).toHaveValue(/A\/B 테스트 결과/);
  await button(page, '이전 질문').click();
  await edit.fill('예약 완료율을 어떤 기준으로 측정했나요?');
  await page.setViewportSize({ width: 1280, height: 560 });
  await expectPulse(mic);
  await expectCoach(page, '마이크를 켜고 질문을 읽어주세요', '3 / 3');
  await page.setViewportSize({ width: 1366, height: 768 });
  await free.click();
  await expect(edit).toHaveValue(
    '하루 중 가장 집중이 잘 되는 시간은 언제인가요?',
  );
  await custom.click();
  await expect(edit).toHaveValue('예약 완료율을 어떤 기준으로 측정했나요?');
  await button(page, '원문 복원').click();
  await expect(edit).toHaveValue('예약 완료율 18%는 어떤 지표로 확인했나요?');
  await expect(send).toBeDisabled();
  await expectPulse(mic);
  await expectCoach(page, '마이크를 켜고 질문을 읽어주세요', '3 / 3');
  await mic.click();
  await expectPulse(send);
  await expect(page.getByText(/면접자 화면에 카드가 3초간/)).toBeVisible();
  await expect(mic).toHaveCSS('animation-name', 'none');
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
  await expect(progress).toHaveText('질문 2');
  await expect(
    page.getByRole('complementary', { name: /연습 안내/ }),
  ).toHaveCount(0);
  await expect(page.getByText(/질문 카드를 먼저 고른 뒤/)).toBeVisible();
  for (const tab of [common, custom, free]) await expectPulse(tab);
  for (const radio of await sheet.getByRole('radio').all())
    await expect(radio).toBeDisabled();
  await expect(send).toBeDisabled();
  await button(page, '내 예약으로 나가기').click();
  await expect(page.getByText(/나만 내 예약으로 돌아가요/)).toBeVisible();
  await button(page, '계속하기').click();
  await custom.click();
  await expectPulse(otter);
  await expect(
    sheet.getByRole('radio', { name: '조용한 고래' }),
  ).toBeDisabled();
  await otter.click();
  await memoTab.click();
  await expect(sheet.getByRole('listitem')).toContainText(
    '첫 답변의 지표 확인',
  );
  await custom.click();
  for (let i = 0; i < 4; i++) await button(page, '다음 질문').click();
  await expect(edit).toHaveCount(0);
  await expect(send).toBeDisabled();
  await expect(
    sheet.getByRole('radio', { name: '차분한 수달' }),
  ).toBeDisabled();
  await expectPulse(whale);
  await whale.click();
  await expect(edit).toHaveValue(/구매 전환율 9%/);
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
  await expect(
    sheet.getByRole('listitem').filter({ hasText: '개별 질문 2' }),
  ).toContainText('실험 방식 확인');
  await expect(send).toBeDisabled();
  await free.click();
  await expect(edit).toBeDisabled();
  await otter.click();
  await expect(edit).toHaveValue('');
  await expect(send).toBeDisabled();
  await common.click();
  await button(page, '다음 질문').click();
  await expectPulse(otter);
  await expectPulse(whale);
  await whale.click();
  await edit.fill('  ');
  await expect(send).toBeDisabled();
  await button(page, '이전 질문').click();
  await button(page, '다음 질문').click();
  await whale.click();
  await expect(edit).toHaveValue('  ');
  await expect(send).toBeDisabled();
  const personalized = '이번 프로젝트에서 맡은 역할이 무엇인가요?';
  await edit.fill(personalized);
  await otter.click();
  await expect(edit).toHaveValue(
    '팀 프로젝트에서 맡은 역할과 기여한 성과는 무엇인가요?',
  );
  await memoTab.click();
  await memo.fill('수달에게 남긴 자유 메모');
  await expectPulse(button(page, '저장'));
  await whale.click();
  await expect(edit).toHaveValue(personalized);
  await memo.fill('고래에게 남긴 질문 메모');
  await expectPulse(button(page, '저장'));
  await expect(send).toHaveCSS('animation-name', 'none');
  await expect(
    sheet.getByText('조용한 고래에게', { exact: true }),
  ).toBeVisible();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await disconnectFakeMicrophone(page);
  await button(page, '음소거로 계속하기').click();
  await expect(edit).toHaveValue(personalized);
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await page.clock.install();
  await send.click();
  await expect(
    page.getByText('조용한 고래에게 수정한 질문을 보냈어요'),
  ).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await button(page, '내 예약으로 나가기').click();
  await expect(
    page.getByRole('dialog', { name: '연습을 중단할까요?' }),
  ).toBeVisible();
  await page.clock.fastForward(4000);
  await button(page, '계속하기').click();
  await expect(sheet.getByText('조용한 고래 답변 중')).toBeVisible();
  await page.clock.fastForward(3000);
  await expect(memo).toHaveValue('수달에게 남긴 자유 메모');
  await expectPulse(button(page, '저장'));
  await button(page, '저장').click();
  await expect(memo).toHaveValue('고래에게 남긴 질문 메모');
  await button(page, '저장 없이 계속').click();
  await expectPulse(finish);
  await expect(progress).toHaveText('조기 종료');
  await expectCoach(page, '면접 종료하기를 눌러주세요', '1 / 1');
  await expect(page.getByText(/모두의 면접이 끝나요/)).toContainText(
    '나만 퇴장',
  );
  await button(page, '내 예약으로 나가기').click();
  await expect(page.getByText(/나만 내 예약으로 돌아가요/)).toBeVisible();
  await button(page, '계속하기').click();
  await expectPulse(finish);
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(mic).toBeDisabled();
  await finish.click();
  await expect(page.getByText('튜토리얼을 모두 마쳤어요!')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText(
    '튜토리얼은 로비에서 다시 할 수 있어요.',
  );
  await page.reload();
  await expectPulse(button(page, '로비 둘러보기'));
  await button(page, '로비 둘러보기').click();
  await expectLobby(page);
  await expect(button(page, '면접방 예약')).toBeEnabled();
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
  const intro = page.getByText('간단하게 자기소개 부탁드려요.');
  await expect(intro).toBeVisible();
  await expect(button(page, '마이크')).toBeDisabled();
  await expect(button(page, '마이크')).toHaveCSS('animation-name', 'none');
  await page.clock.fastForward(1500);
  await button(page, '연습 중단').click();
  await page.clock.fastForward(4000);
  await button(page, '계속하기').click();
  await expect(intro).toBeVisible();
  await expect(button(page, '마이크')).toBeDisabled();
  await page.clock.fastForward(1500);
  await expect(intro).toBeHidden();
  await expectPulse(button(page, '마이크'));
  await button(page, '질문 다시 보기').click();
  await expect(intro).toBeVisible();
  await expect(page.getByText(/마이크를 켜보세요/)).toBeVisible();
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('마이크 권한이 꺼져 있어요')).toBeVisible();
  await expectPulse(button(page, '다시 확인하기'));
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

  test('작은 화면에서도 면접 동작과 안내가 가려지지 않고 바로 로비로 복귀한다', async ({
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
      const guide = page.getByRole('status').filter({ hasText: title });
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

    await expectGuide('마이크를 켜보세요');
    await page.setViewportSize({ width: 568, height: 320 });
    await expectGuide('마이크를 켜보세요');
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
    await openQuestions(page);
    await button(page, '확인하고 면접장으로 이동').tap();
    const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
    await sheet.getByText('차분한 수달').tap();
    await sheet.getByRole('tab', { name: '자유 질문' }).tap();
    await sheet
      .getByRole('textbox', { name: '질문', exact: true })
      .fill('가장 기억에 남는 경험은 무엇인가요?');
    await expectGuide('마이크를 켜고 질문을 읽어주세요');
    await button(page, '마이크').tap();
    await button(page, '질문 보내기').tap();
    await sheet.getByRole('tab', { name: '공통 질문 5' }).tap();
    await sheet.getByText('조용한 고래').tap();
    await button(page, '질문 보내기').tap();
    await expectGuide('면접 종료하기를 눌러주세요');
    await button(page, '면접 종료하기').tap();
    await button(page, '로비 둘러보기').tap();
    await expectLobby(page);
    await page.setViewportSize({ width: 667, height: 375 });
    await expect(
      page.getByRole('complementary', { name: '예약된 면접이 없습니다' }),
    ).toBeVisible();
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
    await button(page, '마이크').tap();
    const dialog = page.getByRole('dialog', {
      name: '마이크 권한이 꺼져 있어요',
    });
    await dialog.getByRole('button', { name: '연습 중단' }).tap();
    await page
      .getByRole('dialog', { name: '연습을 중단할까요?' })
      .getByRole('button', { name: '연습 중단' })
      .tap();
    await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
  });
});
