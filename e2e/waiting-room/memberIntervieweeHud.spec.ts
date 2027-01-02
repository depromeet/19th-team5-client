import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import {
  installFakeMicrophone,
  setFakeMicMode,
} from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { micTestDialog, voiceReviewDialog } from '../support/waitingRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

async function connectRoom(page: Page) {
  const sent: string[] = [];
  let seat: () => void = () => {
    throw new Error('대기실 연결 전');
  };
  await mockRoomAccess(page);
  await disableWebGL(page);
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    const member = {
      participantId: 'self',
      role: 'INTERVIEWEE',
      nickname: '회원 면접자',
      avatar: '2',
      state: 'CONNECTED',
    };
    const participants = () =>
      send('room.participants', { participants: [member] });
    seat = () => {
      send('interview.state', { stage: 'SEATING', seatedParticipantIds: [] });
    };
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type === 'room.join') {
        send('room.joined', { participantId: 'self' });
        participants();
        const now = Date.now();
        send('interview.state', {
          stage: 'WAITING',
          seatedParticipantIds: [],
          serverTime: new Date(now).toISOString(),
          stageEndTime: new Date(now + 600_000).toISOString(),
        });
      }
    });
  });
  return { sent, seat: () => seat() };
}

test('실제 면접자 대기실에서 마이크를 재생하고 내 서류·연습을 확인한 뒤 서버 신호로 면접장에 들어간다', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) errors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(String(res.status()));
  });
  const room = await connectRoom(page);
  await installFakeMicrophone(page);
  await page.route('**/members/me/cover-letters', (route) =>
    route.fulfill({
      json: { items: [{ id: 4, content: '회원이 등록한 자기소개서입니다.' }] },
    }),
  );
  await page.route('**/members/me/experiences', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route('**/members/me/portfolios', (route) =>
    route.fulfill({
      json: { items: [{ id: 9, fileName: '지원서.pdf', sizeBytes: 40 }] },
    }),
  );
  await page.route('**/portfolios/9/file', (route) =>
    route.fulfill({
      json: {
        downloadUrl: 'https://files.example.test/resume.pdf',
        expiresAt: '2099-12-31T00:00:00Z',
      },
    }),
  );
  await page.route('https://files.example.test/resume.pdf', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>서류</p>' }),
  );
  expect((await page.goto('/interviews/31/waiting-room'))?.status()).toBe(200);
  await expect(micTestDialog(page).getByText('00:01')).toBeVisible();
  const portrait = '/images/signup/girlProfile.png';
  await expect(micTestDialog(page).locator('img')).toHaveAttribute(
    'src',
    '/images/signup/boyProfile.png',
  );
  await micTestDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await voiceReviewDialog(page)
    .getByRole('button', { name: '목소리 재생' })
    .click();
  await expect(
    voiceReviewDialog(page).getByRole('button', { name: '나중에 하기' }),
  ).toHaveCount(0);
  await voiceReviewDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const panel = page.getByRole('region', { name: '참가자' });
  await expect(panel).toContainText('회원 면접자 (나)');
  await expect(panel.locator('img')).toHaveAttribute('src', portrait);
  await expect(page.getByRole('timer')).toContainText('면접 시작까지');
  await page.getByRole('button', { name: '내 자소서 펼치기' }).click();
  await expect(
    page.getByRole('complementary', { name: '내가 제출한 서류 2개' }),
  ).toBeVisible();
  await page.getByRole('button', { name: '자세히 보기' }).click();
  const sheet = page.getByRole('dialog', { name: '내 자소서' });
  await expect(sheet).toContainText('회원이 등록한 자기소개서입니다.');
  await expect(sheet.getByRole('tabpanel').locator('img')).toHaveAttribute(
    'src',
    portrait,
  );
  await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await sheet.getByRole('button', { name: '열어보기' }).click();
  const file = page.getByRole('dialog', { name: '지원서.pdf' });
  await expect(file.locator('iframe')).toHaveAttribute(
    'src',
    'https://files.example.test/resume.pdf',
  );
  await file.getByRole('button', { name: '포트폴리오 닫기' }).click();
  await sheet.getByRole('button', { name: '대기실로 돌아가기' }).click();
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  await page.getByRole('button', { name: '연습하기', exact: true }).click();
  // 대기실에서는 음성에 참여하지 않는다.
  expect(room.sent).not.toContain('voice.join');
  room.seat();
  await expect(page.getByRole('button', { name: '앉기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '연습 끝내기' })).toHaveCount(
    0,
  );
  expect(room.sent).not.toContain('room.setReady');
  // 착석 단계가 되면 마이크를 끈 채로 음성에 참여한다.
  await expect.poll(() => room.sent).toContain('voice.join');
  expect(errors).toEqual([]);
});

test('마이크 권한을 다시 허용해 입장하고 실패한 내 서류 조회를 다시 시도할 수 있다', async ({
  page,
}) => {
  await connectRoom(page);
  await installFakeMicrophone(page, 'denied');
  let failed = true;
  await page.route('**/members/me/cover-letters', (route) =>
    failed
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({
          json: { items: [{ id: 1, content: '다시 읽은 서류' }] },
        }),
  );
  for (const endpoint of ['experiences', 'portfolios'])
    await page.route(`**/members/me/${endpoint}`, (route) =>
      route.fulfill({ json: { items: [] } }),
    );
  await page.goto('/interviews/31/waiting-room');
  const permission = page.getByRole('dialog', {
    name: '마이크 권한이 꺼져 있어요',
  });
  await expect(permission).toBeVisible();
  // 마이크 체크는 필수라서 권한을 허용해야 대기실로 들어간다.
  await setFakeMicMode(page, 'granted');
  await permission.getByRole('button', { name: '다시 테스트 하기' }).click();
  await expect(micTestDialog(page).getByText('00:01')).toBeVisible();
  await micTestDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await voiceReviewDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: '내 자소서 펼치기' }).click();
  await page.getByRole('button', { name: '자세히 보기' }).click();
  const sheet = page.getByRole('dialog', { name: '내 자소서' });
  await expect(sheet.getByRole('alert')).toContainText(
    '서류를 불러오지 못했어요',
  );
  failed = false;
  await sheet.getByRole('button', { name: '다시 시도' }).click();
  await expect(sheet).toContainText('다시 읽은 서류');
});

test('내 자소서 hover 요약은 포커스를 뺏지 않고 실제 제출 서류 개수를 표시한다', async ({
  page,
}) => {
  await connectRoom(page);
  await installFakeMicrophone(page);
  await page.route('**/members/me/cover-letters', (route) =>
    route.fulfill({ json: { items: [{ id: 1, content: '자기소개서' }] } }),
  );
  await page.route('**/members/me/experiences', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 1,
            title: '프로젝트 경험',
            role: '개발',
            description: '프로젝트 설명',
            startMonth: '2026-01',
            endMonth: null,
          },
        ],
      },
    }),
  );
  await page.route('**/members/me/portfolios', (route) =>
    route.fulfill({
      json: { items: [{ id: 9, fileName: '지원서.pdf', sizeBytes: 40 }] },
    }),
  );
  await page.goto('/interviews/31/waiting-room');
  await expect(micTestDialog(page).getByText('00:01')).toBeVisible();
  await micTestDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await voiceReviewDialog(page)
    .getByRole('button', { name: '완료', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const toggle = page.getByRole('button', { name: '내 자소서 펼치기' });
  const mic = page.getByRole('button', { name: '마이크', exact: true });
  await mic.focus();
  await expect(toggle).toHaveAccessibleName('내 자소서 펼치기 · 확인 전');
  await toggle.hover();
  const card = page.getByRole('complementary', {
    name: '내가 제출한 서류 3개',
  });
  await expect(card).toBeVisible();
  await expect(mic).toBeFocused();
  await expect(card).toContainText('자기소개서1문항');
  await expect(card).toContainText('경험 · 경력1개');
  await expect(card).toContainText('이력 · 포트폴리오PDF 1개');
  await card.getByRole('heading').hover();
  await expect(card).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(card).toBeHidden();
  await expect(toggle).toHaveAccessibleName('내 자소서 펼치기');
  await toggle.hover();
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(mic).toBeFocused();

  await page.mouse.move(0, 0);
  await toggle.focus();
  await page.keyboard.press('Enter');
  const detail = card.getByRole('button', { name: '자세히 보기' });
  await expect(detail).toBeFocused();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: '내 자소서' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS('background-image', /radial-gradient/);
  await expect(sheet).toContainText('면접관에게 공유됨 · 읽기 전용');
  await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).click();
  await expect(sheet).toContainText('프로젝트 경험');
  await expect(sheet).toContainText('지원서.pdf');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(toggle).toBeFocused();
});

test.describe('터치 환경의 내 자소서', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('터치로 펼치고 빈 서류도 읽기 전용으로 확인한다', async ({ page }) => {
    await connectRoom(page);
    await installFakeMicrophone(page);
    for (const endpoint of ['cover-letters', 'experiences', 'portfolios'])
      await page.route(`**/members/me/${endpoint}`, (route) =>
        route.fulfill({ json: { items: [] } }),
      );
    await page.goto('/interviews/31/waiting-room');
    await expect(micTestDialog(page).getByText('00:01')).toBeVisible();
    await micTestDialog(page)
      .getByRole('button', { name: '완료', exact: true })
      .tap();
    await voiceReviewDialog(page)
      .getByRole('button', { name: '완료', exact: true })
      .tap();
    const participants = page.getByRole('region', { name: '참가자' });
    const npcPrompt = page.getByRole('button', { name: /김대리에게 말 걸기/ });
    await expect(npcPrompt).toBeVisible();
    const participantBox = await participants.boundingBox();
    const promptBox = await npcPrompt.boundingBox();
    if (!participantBox || !promptBox)
      throw new Error('대기실 HUD가 보이지 않아요');
    expect(promptBox.y).toBeGreaterThanOrEqual(
      participantBox.y + participantBox.height,
    );
    const toggle = page.getByRole('button', { name: '내 자소서 펼치기' });
    await toggle.tap();
    const card = page.getByRole('complementary', {
      name: '내가 제출한 서류 0개',
    });
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: '자세히 보기' }).tap();
    const sheet = page.getByRole('dialog', { name: '내 자소서' });
    await expect(sheet).toContainText('등록한 자기소개서가 없어요');
    await expect(
      sheet.getByText('공통 질문을 바탕으로 질문을 작성해주세요.'),
    ).toHaveCount(0);
    await sheet.getByRole('tab', { name: '이력 · 포트폴리오' }).tap();
    await expect(sheet).toContainText('등록한 이력 · 포트폴리오가 없어요');
    await expect(
      sheet.getByText('자소서를 바탕으로 질문을 작성해주세요.'),
    ).toHaveCount(0);
    await sheet.getByRole('button', { name: '대기실로 돌아가기' }).tap();
    await expect(toggle).toBeVisible();
  });
});

test('실시간 김대리 연습은 카드 뒤집기, 질문 이동, 30초 자동 종료와 중간 종료를 지원한다', async ({
  page,
}) => {
  // 좌표 클릭은 바텀시트 애니메이션이 완료된 상태에서 검증한다.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const room = await connectRoom(page);
  await installFakeMicrophone(page);
  for (const endpoint of ['cover-letters', 'experiences', 'portfolios']) {
    await page.route(`**/members/me/${endpoint}`, (route) =>
      route.fulfill({ json: { items: [] } }),
    );
  }
  await page.goto('/interviews/31/waiting-room');
  await passMicTest(page);
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  const sheet = page.getByRole('dialog', { name: '면접 도우미 김대리' });
  const question = sheet.getByRole('heading', {
    name: '1분 자기소개, 시작해볼까요?',
  });
  const bounds = await question.boundingBox();
  if (!bounds) throw new Error('질문 카드가 보이지 않아요.');
  await page.mouse.click(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await expect(sheet.getByText('모범답안 · 1분 자기소개')).toBeVisible();
  await expect(sheet.getByRole('timer')).toHaveCount(0);
  await sheet.getByRole('button', { name: '연습 끝내기' }).click();
  await expect(sheet).toHaveCount(0);
  await page.getByRole('button', { name: /김대리에게 말 걸기/ }).click();
  await sheet.getByRole('button', { name: '모범답안 보기' }).click();
  await sheet.getByRole('button', { name: '질문으로 돌아가기' }).press('Enter');
  await expect(question).toBeVisible();
  const next = sheet.getByRole('button', { name: '다음 질문' });
  await next.click();
  await expect(
    sheet.getByRole('heading', { name: '이 직무에 지원한 이유는 무엇인가요?' }),
  ).toBeVisible();
  await sheet.getByRole('button', { name: '모범답안 보기' }).click();
  await sheet.getByRole('button', { name: '질문으로 돌아가기' }).click();
  const start = sheet.getByRole('button', { name: '연습하기' });
  const stop = sheet.getByRole('button', { name: '연습 끝내기' });
  const timer = sheet.getByRole('timer');
  const now = Date.now();
  await page.clock.setFixedTime(now);
  await start.click();
  await expect(timer).toContainText('남은 연습 시간 00:30');
  await expect(next).toBeDisabled();
  await expect(sheet.getByRole('img', { name: '연습 중' })).toBeVisible();
  await expect(
    sheet.getByRole('heading', { name: '이 직무에 지원한 이유는 무엇인가요?' }),
  ).toBeVisible();
  await page.clock.setFixedTime(now + 16_000);
  await expect(timer).toContainText('00:14');
  await stop.click();
  await expect(sheet).toBeVisible();
  await expect(timer).toHaveCount(0);
  await expect(next).toBeEnabled();
  await start.click();
  await expect(timer).toContainText('00:30');
  await page.clock.setFixedTime(now + 46_000);
  await expect(timer).toHaveCount(0);
  await expect(start).toBeVisible();
  await expect(
    sheet.getByRole('heading', { name: '이 직무에 지원한 이유는 무엇인가요?' }),
  ).toBeVisible();
  await start.click();
  await sheet.getByRole('button', { name: '김대리와 대화 닫기' }).click();
  const confirm = page.getByRole('dialog', { name: '연습을 종료할까요?' });
  await confirm.getByRole('button', { name: '계속 연습하기' }).click();
  await expect(timer).toBeVisible();
  await sheet.getByRole('button', { name: '김대리와 대화 닫기' }).click();
  await confirm.getByRole('button', { name: '종료하기' }).click();
  await expect(sheet).toHaveCount(0);
  expect(room.sent).not.toContain('voice.join');
});
