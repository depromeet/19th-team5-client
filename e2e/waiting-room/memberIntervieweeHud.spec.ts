import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { mockRoomAccess } from '../support/memberRoom.ts';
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
      ready: false,
    };
    const participants = () =>
      send('room.participants', { participants: [member] });
    seat = () => {
      send('interview.state', { stage: 'SEATING', seatedParticipantIds: [] });
    };
    ws.onMessage((raw) => {
      const { type, payload } = JSON.parse(String(raw));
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
      if (type === 'room.setReady') {
        member.ready = payload.ready;
        participants();
      }
    });
  });
  return { sent, seat: () => seat() };
}

test('실제 면접자 대기실에서 마이크를 재생하고 내 서류·준비 상태·연습을 확인한 뒤 서버 신호로 면접장에 들어간다', async ({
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
  await micTestDialog(page)
    .getByRole('button', { name: '마이크 테스트 시작' })
    .click();
  await expect(micTestDialog(page).getByText('00:01')).toBeVisible();
  await micTestDialog(page)
    .getByRole('button', { name: '확인', exact: true })
    .click();
  await voiceReviewDialog(page)
    .getByRole('button', { name: '목소리 재생' })
    .click();
  await expect(
    voiceReviewDialog(page).getByRole('button', { name: '나중에 하기' }),
  ).toHaveCount(0);
  await voiceReviewDialog(page)
    .getByRole('button', { name: '확인', exact: true })
    .click();
  await page.getByRole('button', { name: '다음' }).click();
  await expect(
    page.getByRole('heading', {
      name: '면접 도우미와 면접 연습을 할 수 있어요',
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: '대기실 안내 닫기' }).click();
  const panel = page.getByRole('region', { name: '참가자' });
  await expect(panel).toContainText('회원 면접자 (나)');
  await page.getByRole('button', { name: '준비 완료' }).click();
  await expect(panel).toContainText('준비 완료');
  await expect(page.getByRole('timer')).toContainText('면접 시작까지');
  await page.getByRole('button', { name: '내 자소서 펼치기' }).click();
  await expect(page.getByRole('region', { name: '내 자소서' })).toContainText(
    '회원이 등록한 자기소개서입니다.',
  );
  await page.getByRole('button', { name: '자세히 보기' }).click();
  const sheet = page.getByRole('dialog', { name: '내 자소서' });
  await expect(sheet).toContainText('회원이 등록한 자기소개서입니다.');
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
  room.seat();
  await expect(page.getByRole('button', { name: '앉기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '연습 끝내기' })).toHaveCount(
    0,
  );
  expect(room.sent).toContain('room.setReady');
  expect(room.sent).not.toContain('voice.join');
  expect(errors).toEqual([]);
});

test('마이크를 거부해도 입장하고 실패한 내 서류 조회를 다시 시도할 수 있다', async ({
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
  await page.getByRole('button', { name: '마이크 테스트 시작' }).click();
  await expect(
    page.getByRole('dialog', { name: '마이크 권한이 꺼져 있어요' }),
  ).toBeVisible();
  await page.getByRole('button', { name: '나중에 하기' }).click();
  await page.getByRole('button', { name: '대기실 안내 닫기' }).click();
  await page.getByRole('button', { name: '내 자소서 펼치기' }).click();
  await page.getByRole('button', { name: '자세히 보기' }).click();
  const sheet = page.getByRole('dialog', { name: '내 자소서' });
  await expect(sheet.getByRole('alert')).toContainText(
    '서류를 불러오지 못했어요',
  );
  failed = false;
  await sheet.getByRole('button', { name: '다시 조회' }).click();
  await expect(sheet).toContainText('다시 읽은 서류');
});
