import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './support/account.ts';
import {
  disconnectFakeMicrophone,
  installFakeMicrophone,
  setFakeMicLevel,
  setFakeMicMode,
} from './support/fakeMicrophone.ts';
import {
  finishLobbyTour,
  issueVisitorPass,
  skipLobbyTour,
  skipTutorial,
  submitSignup,
} from './support/signup.ts';
import { disableWebGL } from './support/webgl.ts';

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function expectAction(target: Locator) {
  await expect(target).toBeEnabled();
  await expect(target).toBeInViewport({ ratio: 1 });
  await expect(target).toHaveCSS('animation-name', 'none');
  await expect
    .poll(() =>
      target.evaluate((el) => getComputedStyle(el, '::after').animationName),
    )
    .toBe('none');
}

async function expectCoach(
  page: Page,
  title: string,
  position: string,
  action: '직접 조작' | '다음' = '직접 조작',
) {
  const card = page
    .getByRole('complementary', { name: /연습 안내/ })
    .filter({ has: page.getByRole('heading', { name: title }) });
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(card).toContainText(position);
  await expect(card.getByText(/단계 중 .*단계/)).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(action === '다음' ? 1 : 0);
  if (action === '다음') {
    await expectAction(card.getByRole('button', { name: '다음', exact: true }));
  }
  await expect(
    page.getByRole('complementary', { name: /연습 안내/ }),
  ).toHaveCount(1);
}

async function openSkipFromBar(page: Page) {
  await page
    .locator('header')
    .getByRole('button', { name: '건너뛰기' })
    .click();
  const dialog = page.getByRole('dialog', {
    name: '튜토리얼을 모두 건너뛸까요?',
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    '튜토리얼은 로비 면접 연습방에서 언제든 다시 할 수 있어요.',
  );
  return dialog;
}

async function openQuestions(page: Page) {
  await expectCoach(page, '사전 질문을 작성해요', '1 / 1', '다음');
  await expect(page.getByText('작성한 질문 5개')).toBeVisible();
  await expect(page.getByText('웃긴 수달', { exact: true })).toBeVisible();
  await expect(page.getByText('깔끔한 코끼리', { exact: true })).toBeVisible();
  await expectAction(button(page, '상세보기'));
  await button(page, '상세보기').click();
  await expect(button(page, '대기실로 돌아가기')).toHaveCount(0);
  await expectAction(button(page, '확인하고 면접장으로 이동'));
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
  const start = button(page, '면접자 시작하기');
  await expect(start).toBeFocused();
  await expectAction(start);
  await start.click();
  await expect(
    page.getByText(/대기실은 예약 시각부터 10분 동안/),
  ).toContainText('10시 예약: 10:00~10:10 입장, 10:20 시작');
  await expect(page.getByRole('timer')).toContainText('면접 시작까지');
  if (!touch)
    await expectCoach(page, '면접 시작 전 대기실로 이동해요', '1 / 3', '다음');
  const resume = page.getByRole('button', { name: /내 자소서 펼치기/ });
  await expectAction(resume);
  await resume.click();
  if (!touch)
    await expectCoach(page, '등록한 서류로 면접을 준비해요', '2 / 3', '다음');
  await expectAction(button(page, '상세보기'));
  await expect(
    page.getByText(/면접관이 보는 자기소개서와 경험을/),
  ).toBeVisible();
  await expect(page.getByText('내가 제출한 서류 2개')).toBeVisible();
  await button(page, '상세보기').click();
  await expect(page.getByText('연습용 · 읽기 전용')).toBeVisible();
  await expect(page.getByText(/면접관에게 공유됨/)).toHaveCount(0);
  await expectAction(button(page, '대기실로 돌아가기'));
  await expect(button(page, '건너뛰기')).toHaveCount(0);
  await button(page, '대기실로 돌아가기').click();
  await expect(page.getByText('김대리에게 말을 걸어보세요')).toBeVisible();
  await expect(page.getByLabel(/내 자소서 펼치기 · 확인 전/)).toBeHidden();
  // 튜토리얼에서는 김대리와 대화하지 않고 말 걸기 위치만 보여 준 뒤 ‘다음’으로 넘어간다.
  const talk = page.getByRole('button', { name: /김대리에게 말 걸기/ });
  await expect(talk).toBeVisible();
  await expect(talk.locator('xpath=ancestor::*[@inert]')).toHaveCount(1);
  if (!touch)
    await expectCoach(page, '김대리에게 말을 걸어보세요', '3 / 3', '다음');
  await expect(button(page, '연습하기')).toHaveCount(0);
  const next = page
    .getByRole('complementary', { name: '면접자 연습 안내' })
    .getByRole('button', { name: '다음', exact: true });
  await expectAction(next);
  if (touch) await next.tap();
  else await next.click();
  await expect(page.getByText('김대리에게 말을 걸어보세요')).toHaveCount(0);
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
  await button(page, '건너뛰기').click();
  await button(page, '튜토리얼 계속 진행하기').click();
  await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
  await button(page, '면접자 시작하기').click();
  // 진행 바에서 계속하면 하던 단계로 돌아가고, 건너뛰면 바로 로비로 나간다.
  const skip = await openSkipFromBar(page);
  await skip.getByRole('button', { name: '튜토리얼 계속 진행하기' }).click();
  await expect(skip).toBeHidden();
  await expectCoach(page, '면접 시작 전 대기실로 이동해요', '1 / 3', '다음');
  await (await openSkipFromBar(page))
    .getByRole('button', { name: '건너뛰기', exact: true })
    .click();
  await expect(page).toHaveURL('/lobby');
  await skipLobbyTour(page);
  await expectLobby(page);
  await page.goto('/signup/pass');
  await expect(entry).toHaveAttribute('href', '/lobby');
  await entry.click();
  await expectLobby(page);
});

test('대기실에서 건너뛰기 확인창이 열린 동안에는 남은 시간이 줄지 않는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.clock.install();
  await page.goto('/tutorial');
  await button(page, '면접자 시작하기').click();
  const timer = page.getByRole('timer');
  await expect(timer).toContainText('면접 시작까지');
  const skip = await openSkipFromBar(page);
  await page.clock.fastForward(60_000);
  await skip.getByRole('button', { name: '튜토리얼 계속 진행하기' }).click();
  await expect(skip).toBeHidden();
  // 확인창에 머문 1분은 빼고, 대기실에 들어온 뒤 흐른 몇 초만 줄어든다.
  await expect(timer).toContainText(/10:00|09:5\d/);
});

test('회원의 첫 직접 로비 입장에는 로비 안내가 열리고 완료 후 재입장에는 열리지 않는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await issueVisitorPass(page);
  await page.goto('/lobby');
  await finishLobbyTour(page);
  await expectLobby(page);
  await page.reload();
  await expectLobby(page);
  await page.goto('/lobby');
  await expectLobby(page);
});

test('회원의 튜토리얼 전체 건너뛰기는 이전 로비 안내 완료 여부와 관계없이 안내를 연다', async ({
  page,
}) => {
  await disableWebGL(page);
  await issueVisitorPass(page);
  await page.goto('/lobby');
  await skipLobbyTour(page);
  await expectLobby(page);
  await page.goto('/tutorial');
  await skipTutorial(page);
  await expectLobby(page);
  await page.reload();
  await expectLobby(page);
});

test('로비 면접 연습장에서 재연습을 중단하고 나와도 가입 안내를 반복하지 않는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await issueVisitorPass(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/lobby');
  await skipLobbyTour(page);
  const practice = button(page, '면접 연습장');
  await expect(practice).toBeVisible();
  await button(page, '예약된 면접 펼치기').click();
  const card = page.getByRole('complementary', {
    name: '예약된 면접이 없습니다',
  });
  await expect(card).toBeVisible();
  expect(
    await practice.evaluate((el) => el.getBoundingClientRect().bottom),
  ).toBeLessThanOrEqual(
    await card.evaluate((el) => el.getBoundingClientRect().top),
  );
  await practice.click();
  await expect(page).toHaveURL('/tutorial');
  await button(page, '면접자 시작하기').click();
  await (await openSkipFromBar(page))
    .getByRole('button', { name: '건너뛰기', exact: true })
    .click();
  await expectLobby(page);
  await page.goto('/signup/pass');
  await expect(
    page.getByRole('link', { name: '로비로 입장하기' }),
  ).toHaveAttribute('href', '/tutorial');
});

test('출입증에서 면접자 연습을 마치고 로비에서 면접관 연습을 이어간다', async ({
  page,
}) => {
  await installFakeMicrophone(page);
  await startPractice(page, { member: true });
  await expect(page.getByText('이동해서 자리에 앉아주세요')).toBeVisible();
  await page.keyboard.press('Space');
  await button(page, '다음').click();
  const mic = button(page, '마이크');
  await mic.click();
  await expect(
    page.getByText('최근에 크게 의견이 달랐던 적이 있나요?'),
  ).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await button(page, '건너뛰기').click();
  await button(page, '건너뛰기').click();
  await skipLobbyTour(page);
  await page.reload();
  const scene = await page
    .getByText(/3D 로비를 표시할 수 없어요/)
    .evaluateHandle((node) => node);
  await button(page, '면접 연습장').click();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  expect(await scene.evaluate((node) => node.isConnected)).toBe(true);
  await button(page, '건너뛰기').click();
  await button(page, '건너뛰기').click();
  await expectLobby(page);
  expect(await scene.evaluate((node) => node.isConnected)).toBe(true);
  await button(page, '면접 연습장').click();
  await button(page, '면접관 시작하기').click();
  await expect(page.getByText('사전 질문을 작성해요')).toBeVisible();
});

test('출입증 발급 전 회원에게 비회원의 완료 기록을 표시하지 않는다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto('/tutorial');
  await page.evaluate(() =>
    sessionStorage.setItem('moing:tutorial:guest:role', 'interviewee'),
  );
  await page.reload();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await page.goto('/signup');
  await submitSignup(page);
  await page.goto('/tutorial');
  await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
});

test('비회원이 연습을 건너뛰면 로비 투어 없이 비회원 메뉴가 유지된다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto('/tutorial');
  await button(page, '건너뛰기').click();
  const dialog = page.getByRole('dialog', {
    name: '튜토리얼을 모두 건너뛸까요?',
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    '튜토리얼은 로비 면접 연습방에서 언제든 다시 할 수 있어요.',
  );
  await button(page, '건너뛰기').click();
  await expectLobby(page);
  await expect(button(page, '로그인')).toBeVisible();
  await expect(button(page, '면접방 예약')).toHaveCount(0);
  await page.reload();
  await expectLobby(page);
  await expect(button(page, '로그인')).toBeVisible();
  await expect(button(page, '면접방 예약')).toHaveCount(0);
});

test('회원은 로비 안내를 건너뛴 직후 키오스크와 예약 버튼을 사용할 수 있다', async ({
  page,
}) => {
  // 3D 대체 화면에서는 처음부터 키오스크 앞에 있다.
  await disableWebGL(page);
  await enterMemberTutorial(page);
  await button(page, '건너뛰기').click();
  await button(page, '건너뛰기').click();
  await skipLobbyTour(page);
  await expectLobby(page);
  await expect(button(page, '면접방 예약')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page).toHaveURL('/lobby/booking');
  await page.goBack();
  await page.reload();
  await expectLobby(page);
  await button(page, '면접방 예약').click();
  await expect(page).toHaveURL('/lobby/booking');
});

test('창 크기를 바꿔도 자기소개서 두 탭이 화면 전체를 덮고 돌아가기 버튼이 보인다', async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto('/tutorial');
  await button(page, '면접자 시작하기').click();
  const open = page.getByRole('button', { name: /내 자소서 펼치기/ });
  await open.click();
  await button(page, '내 자소서 접기').click();
  await expectAction(open);
  await open.click();
  const sizes = [
    { width: 1024, height: 600 },
    { width: 1280, height: 560 },
    { width: 1600, height: 930 },
    { width: 1601, height: 930 },
    { width: 1799, height: 930 },
    { width: 1920, height: 1080 },
  ];
  const detail = button(page, '상세보기');
  for (const size of sizes) {
    await page.setViewportSize(size);
    await expectAction(detail);
    await expectCoach(page, '등록한 서류로 면접을 준비해요', '2 / 3', '다음');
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
    await expect(page.getByText('PDF 1개')).toBeInViewport({ ratio: 1 });
  }
  await detail.click();
  const dialog = page.getByRole('dialog', { name: '예시 자기소개서' });
  const back = button(page, '대기실로 돌아가기');
  await expect(
    page.locator('header').filter({ hasText: '건너뛰기' }),
  ).toHaveCount(0);
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const name of ['자기소개서', '이력 · 포트폴리오']) {
      await dialog.getByRole('tab', { name, exact: true }).click();
      await expect(dialog).toBeInViewport({ ratio: 1 });
      expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...size });
      await expectAction(back);
    }
  }
  await expect(dialog.getByText('좌석 예약 서비스 리디자인')).toBeVisible();
  await expect(
    dialog.getByRole('heading', { name: '포트폴리오 · 첨부파일 1' }),
  ).toBeVisible();
  await expect(
    dialog.getByText('포트폴리오_2026.pdf', { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByText(/\.pdf/i)).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(back).toHaveCSS('animation-name', 'none');
  await expect(back).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(page.getByText('김대리에게 말을 걸어보세요')).toBeVisible();
  await expect(button(page, '건너뛰기')).toBeVisible();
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
  await page.setViewportSize({ width: 1920, height: 1080 });
  await installFakeMicrophone(page);
  await startPractice(page, { member: true });
  await expect(page.getByText('이동해서 자리에 앉아주세요')).toBeVisible();
  await expectCoach(page, '이동해서 자리에 앉아주세요', '1 / 3');
  await expectAction(button(page, '위쪽 의자에 앉기'));
  await expectAction(button(page, 'Space 앉기'));
  await page.keyboard.press('Space');
  await expect(page.getByText('간단하게 자기소개 부탁드려요.')).toBeVisible();
  const mic = button(page, '마이크');
  await expect(mic).toBeDisabled();
  await expect(button(page, '질문 닫기')).toHaveCount(0);
  await expect(button(page, '질문 다시 보기')).toHaveCount(0);
  await expectCoach(page, '질문 카드를 잘 봐주세요', '2 / 3', '다음');
  await expect(
    page.getByRole('complementary', { name: '면접자 연습 안내' }),
  ).toHaveCSS('height', '228px');
  await button(page, '다음').click();
  await expectAction(mic);
  await expectCoach(page, '지금 마이크를 켜고 답해보세요', '3 / 3');
  await mic.click();
  await expect(
    page.getByText('최근에 크게 의견이 달랐던 적이 있나요?'),
  ).toBeVisible();
  await expect(mic).toBeEnabled();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  await button(page, '면접관 시작하기').click();
  await expect(page.getByText(/사전 질문을 작성해요/)).toBeVisible();
  const skip = await openSkipFromBar(page);
  await skip.getByRole('button', { name: '튜토리얼 계속 진행하기' }).click();
  await expect(page.getByText(/사전 질문을 작성해요/)).toBeVisible();
  await page.reload();
  await expect(page.getByText('다음은 면접관이에요')).toBeVisible();
  await expect(page.getByText('완료', { exact: true })).toHaveCount(1);
  await button(page, '면접관 시작하기').click();
  // 면접관 대기실에서는 내 면접관 닉네임에 (나)와 마이크 확인중이 붙는다.
  const people = page.getByRole('region', { name: '참가자' });
  await expect(
    people.getByRole('listitem').filter({ hasText: '단단한 곰 (나)' }),
  ).toContainText('마이크 확인중');
  await expect(people.getByText('차분한 수달', { exact: true })).toBeVisible();
  await expect(people.getByText(/\(나\)/)).toHaveCount(1);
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
  await expect(sheet).toHaveCSS('height', '463px');
  for (const name of ['차분한 수달', '조용한 고래']) {
    await expectAction(sheet.getByText(name, { exact: true }));
  }
  await expect(mic).toBeDisabled();
  await expect(button(page, '다음 질문')).toBeDisabled();
  const ab = 'A/B 테스트 결과가 예상과 달랐다면 어떻게 했을까요?';
  const metric = '예약 완료율 18%는 어떤 지표로 확인했나요?';
  await expect(sheet.getByText(ab, { exact: true })).toBeVisible();
  // 실제 면접실처럼 질문 문장은 고칠 수 없다.
  await expect(
    sheet.getByRole('textbox', { name: '질문', exact: true }),
  ).toHaveCount(0);
  const otter = sheet.getByText('차분한 수달', { exact: true });
  const whale = sheet.getByText('조용한 고래', { exact: true });
  const common = sheet.getByRole('tab', { name: '공통 질문 5' });
  const custom = sheet.getByRole('tab', { name: /개별 질문/ });
  await expect(sheet.getByRole('tab')).toHaveCount(3);
  await expect(sheet.getByRole('tab', { name: '자유 질문' })).toHaveCount(0);
  await expect(button(page, '내 예약으로 나가기')).toHaveCount(0);
  const memo = sheet.getByRole('textbox', { name: '면접 메모' });
  const memoTab = sheet.getByRole('tab', { name: '메모' });
  const progress = page
    .getByLabel('연습 진행 단계')
    .locator('[aria-current=step]');
  await expect(progress).toHaveText('질문 1');
  await expect(button(page, '이 질문 선택')).toHaveCount(0);
  for (const tab of [common, custom]) await expect(tab).toBeDisabled();
  await whale.click();
  await expect(custom).toHaveText('개별 질문 2');
  await otter.click();
  await expect(custom).toHaveText('개별 질문 3');
  await expectCoach(page, '질문 카드를 골라주세요', '2 / 3');
  await expect(
    page.getByText('공통 질문,내가 쓴 개별 질문 중 하나를 골라주세요.'),
  ).toBeVisible();
  // 공통 질문 카운터는 실제 공통 질문 수를 따른다.
  await expect(sheet.getByText('1 / 5', { exact: true })).toBeVisible();
  for (const tab of [common, custom]) await expectAction(tab);
  await common.click();
  await expectAction(send);
  await expectAction(mic);
  await custom.click();
  await expect(sheet.getByText(metric, { exact: true })).toBeVisible();
  await button(page, '다음 질문').click();
  await expect(sheet.getByText(ab, { exact: true })).toBeVisible();
  await button(page, '이전 질문').click();
  await expect(sheet.getByText(metric, { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 560 });
  await expectAction(send);
  await expectCoach(page, '질문을 보낸 다음 마이크를 켜고 읽어주세요', '3 / 3');
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(
    page.getByText(/질문 문장 클릭|질문 문장에 내용을 입력/),
  ).toHaveCount(0);
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expectAction(send);
  await expectAction(mic);
  await expectCoach(page, '질문을 보낸 다음 마이크를 켜고 읽어주세요', '3 / 3');
  await send.click();
  await expect(send).toBeDisabled();
  await expect(page.getByText(/면접자 화면에 카드가 3초/)).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  // 보낸 뒤 마이크를 켜면 안내는 오른쪽 위로 옮겨가지 않고 제자리에서 닫힌다.
  await expect(page.locator('aside[data-placement=read]')).toHaveCount(0);
  await expect(page.getByText(/면접자 화면에 카드가 3초/)).toBeHidden();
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
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: '메모를 저장하거나 지워주세요' }),
  ).toBeVisible();
  await expect(progress).toHaveText('질문 1');
  await expect(memo).toHaveValue('첫 답변의 지표 확인');
  await expectAction(button(page, '저장'));
  await button(page, '저장').click();
  await expect(progress).toHaveText('질문 2');
  await expect(
    page.getByRole('complementary', { name: /연습 안내/ }),
  ).toHaveCount(0);
  await expect(page.getByText(/이번에는 직접 질문해보세요/)).toBeVisible();
  for (const tab of [common, custom]) await expectAction(tab);
  for (const radio of await sheet.getByRole('radio').all())
    await expect(radio).toBeDisabled();
  await expect(send).toBeDisabled();
  await custom.click();
  await expectAction(otter);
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
  await expect(send).toBeDisabled();
  await expect(
    sheet.getByRole('radio', { name: '차분한 수달' }),
  ).toBeDisabled();
  await expectAction(whale);
  await whale.click();
  await expect(
    sheet.getByText(
      '구매 전환율 9%를 올린 실험에서 가장 어려웠던 점은 무엇인가요?',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(send).toBeEnabled();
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
  await common.click();
  await button(page, '다음 질문').click();
  await expectAction(otter);
  await expectAction(whale);
  await whale.click();
  const role = sheet.getByText(
    '팀 프로젝트에서 맡은 역할과 기여한 성과는 무엇인가요?',
    { exact: true },
  );
  await expect(role).toBeVisible();
  await expect(send).toBeEnabled();
  await otter.click();
  await expect(role).toBeVisible();
  await memoTab.click();
  await memo.fill('수달에게 남긴 자유 메모');
  await expectAction(button(page, '저장'));
  await whale.click();
  await expect(role).toBeVisible();
  await memo.fill('고래에게 남긴 질문 메모');
  await expectAction(button(page, '저장'));
  await expect(send).toHaveCSS('animation-name', 'none');
  await expect(sheet.getByRole('radio', { name: '조용한 고래' })).toBeChecked();
  await expect(sheet.getByText('남은 시간')).toBeVisible();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  // 질문 2에서 켰다가 음소거한 마이크가 끊기면 음소거로 계속할 수 있다.
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await disconnectFakeMicrophone(page);
  await button(page, '음소거로 계속하기').click();
  await expect(role).toBeVisible();
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await page.clock.install();
  await send.click();
  await expect(send).toBeDisabled();
  // 보낸 뒤 마이크를 켜고 읽기 전에는 면접자가 답하지 않고 타이머도 멈춘다.
  const waitingMic = page.getByText('마이크를 켜고 질문을 읽어주세요');
  const whaleAnswering = page
    .getByRole('listitem')
    .filter({ hasText: '조용한 고래' })
    .getByRole('img', { name: '마이크 켜짐' });
  await expect(waitingMic).toBeVisible();
  await expect(whaleAnswering).toHaveCount(0);
  await page.clock.fastForward(5000);
  await expect(waitingMic).toBeVisible();
  await expect(finish).toBeDisabled();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('면접자가 답변 중이에요')).toBeVisible();
  await expect(whaleAnswering).toBeVisible();
  await memo.fill('고래 답변 중 입력한 메모');
  await expect(memo).toBeFocused();
  await page.clock.fastForward(3000);
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(memo).toBeFocused();
  await expect(sheet.getByRole('radio', { name: '조용한 고래' })).toBeChecked();
  await expect(memo).toHaveValue('고래 답변 중 입력한 메모');
  await memo.press('End');
  await page.keyboard.insertText(' 이어쓰기');
  await expect(memo).toHaveValue('고래 답변 중 입력한 메모 이어쓰기');
  await expectAction(button(page, '저장'));
  await button(page, '저장').click();
  await expect(sheet.getByRole('radio', { name: '차분한 수달' })).toBeChecked();
  await expect(memo).toHaveValue('수달에게 남긴 자유 메모');
  await memo.fill('');
  await expectAction(finish);
  await expect(progress).toHaveText('조기 종료');
  await expectCoach(page, '면접 종료 버튼을 눌러주세요', '1 / 1');
  await expect(
    page.getByText(/모든 참가자의 면접이 함께 끝나요/),
  ).toBeVisible();
  await expect(finish).toHaveText('');
  await expect(mic).toHaveAttribute('aria-pressed', 'false');
  await expect(mic).toBeDisabled();
  await finish.click();
  await expect(page.getByText('튜토리얼을 모두 마쳤어요!')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText(
    '튜토리얼은 로비 면접 연습방에서 다시 할 수 있어요.',
  );
  await expect(page.getByRole('dialog').getByRole('button')).toHaveCount(1);
  await page.reload();
  // 이전에 로비 안내를 마친 회원도 면접 튜토리얼 완료 시 다시 안내를 받는다.
  await page.evaluate(() =>
    localStorage.setItem('moing:lobby-tour:tester@example.com', '1'),
  );
  await expect(page.getByText('튜토리얼을 모두 마쳤어요!')).toBeVisible();
  await expectAction(button(page, '로비로 이동하기'));
  await button(page, '로비로 이동하기').click();
  await finishLobbyTour(page);
  await expectLobby(page);
  await expect(button(page, '면접방 예약')).toBeEnabled();
  await page.reload();
  await expectLobby(page);
  // 모두 마친 뒤 로비로 나가면 연습장은 처음부터 다시 시작한다.
  await button(page, '면접 연습장').click();
  await expect(page.getByText('튜토리얼을 시작할게요')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await expectAction(button(page, '면접자 시작하기'));
  await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('1분 자동 착석 후 마이크 거부를 복구하고 발화 뒤 무음으로 마친다', async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.clock.install();
  await installFakeMicrophone(page, 'denied');
  await startPractice(page);
  // 면접장으로 이동하는 전환 화면을 넘긴다.
  await page.clock.fastForward(1500);
  await expect(page.getByText('이동해서 자리에 앉아주세요')).toBeVisible();
  await page.clock.fastForward(60_000);
  const intro = page.getByText('간단하게 자기소개 부탁드려요.');
  await expect(intro).toBeVisible();
  await expect(button(page, '마이크')).toBeDisabled();
  await expect(button(page, '마이크')).toHaveCSS('animation-name', 'none');
  await page.clock.fastForward(1500);
  await expect(intro).toBeVisible();
  await expect(button(page, '마이크')).toBeDisabled();
  await page.clock.fastForward(1500);
  await expect(intro).toBeHidden();
  await expectAction(button(page, '마이크'));
  await expect(button(page, '질문 다시 보기')).toHaveCount(0);
  await expectCoach(page, '지금 마이크를 켜고 답해보세요', '3 / 3');
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('마이크 권한이 꺼져 있어요')).toBeVisible();
  await expectAction(button(page, '다시 확인하기'));
  await setFakeMicMode(page, 'missing');
  await button(page, '다시 확인하기').click();
  await expect(page.getByText('연결된 마이크가 없어요')).toBeVisible();
  await setFakeMicMode(page, 'granted');
  await button(page, '다시 확인하기').click();
  await expect(page.getByText('이번엔 직접 면접을 진행해보세요')).toBeVisible();
  await mic.click();
  await expect(
    page.getByText('다 말하면 면접관이 연습을 마무리해요'),
  ).toBeVisible();
  await page.clock.fastForward(3500);
  await expect(
    page.getByText('최근에 크게 의견이 달랐던 적이 있나요?'),
  ).toBeHidden();
  await expect(button(page, '질문 다시 보기')).toHaveCount(0);
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await setFakeMicLevel(page, 0.8);
  await expect(page.locator('span[data-speaking=true]')).toBeVisible();
  await setFakeMicLevel(page, 0);
  await expect(page.locator('span[data-speaking=true]')).toHaveCount(0);
  await page.clock.fastForward(1000);
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('면접자 플로우 튜토리얼 완료!')).toBeVisible();
});

test('발화 중이나 무음 중에 마이크가 바뀌면 새 입력을 기다린다', async ({
  page,
}) => {
  await page.clock.install();
  await installFakeMicrophone(page);
  await startPractice(page);
  // 면접장으로 이동하는 전환 화면을 넘긴다.
  await page.clock.fastForward(1500);
  await expect(page.getByText('이동해서 자리에 앉아주세요')).toBeVisible();
  await page.keyboard.press('Space');
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('이번엔 직접 면접을 진행해보세요')).toBeVisible();
  await mic.click();
  for (const duringSilence of [false, true]) {
    await setFakeMicLevel(page, 0.8);
    await expect(page.locator('span[data-speaking=true]')).toBeVisible();
    if (duringSilence) {
      await setFakeMicLevel(page, 0);
      await expect(page.locator('span[data-speaking=true]')).toHaveCount(0);
    }
    await disconnectFakeMicrophone(page);
    await expect(page.getByText('연결된 마이크가 없어요')).toBeVisible();
    await button(page, '다시 확인하기').click();
    await expect(
      page.getByText('다 말하면 면접관이 연습을 마무리해요'),
    ).toBeVisible();
    await page.clock.fastForward(3000);
    await expect(
      page.getByText('다 말하면 면접관이 연습을 마무리해요'),
    ).toBeVisible();
  }
  await mic.click();
  await expect(page.getByText('면접자 플로우 튜토리얼 완료!')).toBeVisible();
});

test('설명 다섯 곳에서만 다음을 눌러 상세보기 없이 두 역할을 진행한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await disableWebGL(page);
  await installFakeMicrophone(page);
  await page.goto('/tutorial');
  await button(page, '면접자 시작하기').click();
  const next = button(page, '다음');
  await expectCoach(page, '면접 시작 전 대기실로 이동해요', '1 / 3', '다음');
  await next.click();
  await expectCoach(page, '등록한 서류로 면접을 준비해요', '2 / 3', '다음');
  await expectAction(button(page, '상세보기'));
  await next.click();
  await expect(page.getByText('내가 제출한 서류 2개')).toBeHidden();
  await expectCoach(page, '김대리에게 말을 걸어보세요', '3 / 3', '다음');
  await next.click();
  await expect(page.getByText('면접장으로 이동할게요')).toBeVisible();
  await expectCoach(page, '이동해서 자리에 앉아주세요', '1 / 3');
  await page.keyboard.press('Space');
  await expectCoach(page, '질문 카드를 잘 봐주세요', '2 / 3', '다음');
  await next.click();
  await expectCoach(page, '지금 마이크를 켜고 답해보세요', '3 / 3');
  const mic = button(page, '마이크');
  await mic.click();
  await expect(page.getByText('이번엔 직접 면접을 진행해보세요')).toBeVisible();
  await mic.click();
  await expect(mic).toHaveAttribute('aria-pressed', 'true');
  await mic.click();
  await button(page, '면접관 시작하기').click();
  await expectCoach(page, '사전 질문을 작성해요', '1 / 1', '다음');
  await next.click();
  await expect(page.getByText('면접장으로 이동할게요')).toBeVisible();
  await expectCoach(page, '질문할 면접자를 골라주세요', '1 / 3');
});

test.describe('터치 기기', () => {
  test.use({
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
  });

  test('가로 화면에서 남은 시간과 서류 안내 및 조작 버튼이 모두 보인다', async ({
    page,
  }) => {
    await disableWebGL(page);
    await page.setViewportSize({ width: 568, height: 320 });
    await page.goto('/tutorial');
    await button(page, '면접자 시작하기').tap();
    await expectCoach(page, '면접 시작 전 대기실로 이동해요', '1 / 3', '다음');
    await button(page, '다음').tap();
    await expectCoach(page, '등록한 서류로 면접을 준비해요', '2 / 3', '다음');
    await expectAction(button(page, '상세보기'));
    await button(page, '다음').tap();
    await expectCoach(page, '김대리에게 말을 걸어보세요', '3 / 3', '다음');
    await expect(
      page
        .getByRole('button', { name: /김대리에게 말 걸기/ })
        .locator('xpath=ancestor::*[@inert]'),
    ).toHaveCount(1);
  });

  test('작은 화면에서도 면접 동작과 안내가 가려지지 않고 로비 투어를 마친다', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await installFakeMicrophone(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await startPractice(page, { touch: true, member: true });
    await button(page, '바로 앉기').tap();

    async function expectGuide(title: string) {
      const guide = page.getByRole('status').filter({ hasText: title });
      await expect(guide).toBeInViewport({ ratio: 1 });
      const bar = page
        .locator('header')
        .filter({ has: button(page, '건너뛰기') });
      const headerBottom = await bar.evaluate(
        (el) => el.getBoundingClientRect().bottom,
      );
      expect(
        await guide.evaluate((el) => el.getBoundingClientRect().top),
      ).toBeGreaterThanOrEqual(headerBottom);
    }

    await expectGuide('지금 마이크를 켜고 답해보세요');
    await page.setViewportSize({ width: 568, height: 320 });
    await expectGuide('지금 마이크를 켜고 답해보세요');
    await button(page, '마이크').tap();
    await expectGuide('이번엔 직접 면접을 진행해보세요');
    await expect(
      page.getByText('최근에 크게 의견이 달랐던 적이 있나요?'),
    ).toBeVisible();
    await button(page, '마이크').tap();
    const hint = button(page, '마이크');
    await expect(hint).toHaveAttribute('aria-pressed', 'true');
    await expectGuide('다 말하면 면접관이 연습을 마무리해요');
    const question = page.getByText('최근에 크게 의견이 달랐던 적이 있나요?');
    expect(
      await question.evaluate((el) => el.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(
      await hint.evaluate((el) => el.getBoundingClientRect().top),
    );
    await button(page, '마이크').tap();
    await page.setViewportSize({ width: 320, height: 568 });
    await button(page, '면접관 시작하기').tap();
    await openQuestions(page);
    await button(page, '확인하고 면접장으로 이동').tap();
    const sheet = page.getByRole('dialog', { name: '면접관 질문 카드' });
    await sheet.getByText('차분한 수달').tap();
    await sheet.getByRole('tab', { name: '공통 질문 5' }).tap();
    await expectGuide('마이크를 켜고 읽어주세요');
    await expectAction(button(page, '마이크'));
    await button(page, '마이크').tap();
    await button(page, '질문 보내기').tap();
    await page.setViewportSize({ width: 844, height: 390 });
    await expectGuide('이번에는 직접 질문해보세요');
    await sheet.getByRole('tab', { name: '공통 질문 5' }).tap();
    await sheet.getByText('조용한 고래').tap();
    await expectAction(button(page, '질문 보내기'));
    // 질문 2로 넘어오면 마이크가 꺼지므로 보낸 뒤 다시 켜고 읽는다.
    await expect(button(page, '마이크')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await button(page, '질문 보내기').tap();
    await expectGuide('마이크를 켜고 질문을 읽어주세요');
    await button(page, '마이크').tap();
    await expectGuide('면접자가 답변 중이에요');
    await page.setViewportSize({ width: 320, height: 568 });
    await expectGuide('면접 종료 버튼을 눌러주세요');
    await button(page, '면접 종료하기').tap();
    await button(page, '로비로 이동하기').tap();
    await finishLobbyTour(page);
    await expectLobby(page);
    await page.setViewportSize({ width: 667, height: 375 });
    await button(page, '예약된 면접 펼치기').tap();
    await expect(
      page.getByRole('complementary', { name: '예약된 면접이 없습니다' }),
    ).toBeVisible();
    await expect(button(page, '면접방 예약')).toBeVisible();
  });

  test('이동 키 없이 착석한 뒤 권한 안내에서 연습을 중단한다', async ({
    page,
  }) => {
    await installFakeMicrophone(page, 'denied');
    await startPractice(page, { touch: true });
    await button(page, '바로 앉기').tap();
    await button(page, '마이크').tap();
    const dialog = page.getByRole('dialog', {
      name: '마이크 권한이 꺼져 있어요',
    });
    await dialog.getByRole('button', { name: '건너뛰기' }).tap();
    await expect(
      page.getByRole('dialog', { name: '연습을 중단할까요?' }),
    ).toHaveCount(0);
    await expect(page.getByText('미완료', { exact: true })).toHaveCount(2);
  });
});
