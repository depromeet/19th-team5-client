import { expect, type Page, test } from '@playwright/test';
import { mockRoomAccess } from './support/memberRoom.ts';
import { resultData } from './support/resultData.ts';
import { disableWebGL } from './support/webgl.ts';

async function mockFeedback(page: Page) {
  await mockRoomAccess(page);
  const submitted = new Set<number>();
  let deadline: string | undefined;
  await page.route('**/reservations/112/result', (route) =>
    route.fulfill({ json: resultData }),
  );
  await page.route('**/reservations/112/likes/*', (route) =>
    route.fulfill({ status: 204 }),
  );
  await page.route('**/members/me', (route) =>
    route.fulfill({
      json: {
        email: 'member@example.test',
        nickname: '연습회원',
        createdAt: '2026-11-20T00:00:00Z',
        avatarId: 1,
        ticketBalance: submitted.size === 2 ? 4 : 3,
      },
    }),
  );
  await page.route('**/interview-rooms/31/evaluations', async (route) => {
    const req = route.request();
    if (req.method() === 'POST') {
      const { intervieweeId } = req.postDataJSON();
      expect(submitted.has(intervieweeId)).toBe(false);
      submitted.add(intervieweeId);
      return route.fulfill({
        status: 201,
        json: {
          submittedCount: submitted.size,
          totalCount: 2,
          ticketGranted: submitted.size === 2 ? 1 : 0,
        },
      });
    }
    deadline ??= await page.evaluate(() =>
      new Date(Date.now() + 300_000).toISOString(),
    );
    return route.fulfill({
      json: {
        deadline,
        interviewees: ['차분한 수달', '씩씩한 토끼'].map((nickname, i) => ({
          intervieweeId: i + 1,
          nickname,
          avatarId: i + 1,
          submitted: submitted.has(i + 1),
        })),
      },
    });
  });
}

test('받은 평가는 직접 열어 조회할 수 있고 작성 시간을 시작하지 않는다', async ({
  page,
}) => {
  await page.clock.install();
  await mockFeedback(page);
  await page.goto('/received-review?reservationId=112');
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
  await page.goto('/write-review?roomId=31');
  await expect(page.getByRole('textbox').first()).toBeEditable();
  await expect(page.getByRole('timer')).toBeVisible();
});

function interviewee(page: Page, name: string) {
  return page.getByRole('region', { name, exact: true });
}

async function fill(page: Page, name: string) {
  const section = interviewee(page, name);
  await section.getByText('구체적인 사례', { exact: true }).click();
  await section.getByText('없어요', { exact: true }).click();
}

test('면접자 전원의 평가표를 한 화면에 두고 빈칸이 있으면 제출 전에 안내한다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockFeedback(page);
  await page.goto('/write-review?roomId=31');
  await expect(interviewee(page, '차분한 수달')).toBeVisible();
  await expect(interviewee(page, '씩씩한 토끼')).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await fill(page, '차분한 수달');
  await expect(page.getByText('1 / 2명')).toBeVisible();
  await page.getByRole('button', { name: '제출하기' }).click();
  const blank = page.getByRole('dialog', {
    name: '아직 고르지 않은 항목이 있어요',
  });
  await blank.getByRole('button', { name: '계속 작성하기' }).click();
  await expect(blank).toBeHidden();
  const second = interviewee(page, '씩씩한 토끼');
  await expect(
    second.getByRole('checkbox', { name: '구체적인 사례' }),
  ).toBeFocused();
  await expect(second.getByText('1개 이상 선택해주세요.')).toHaveCount(2);
  await expect(
    interviewee(page, '차분한 수달').getByText('1개 이상 선택해주세요.'),
  ).toHaveCount(0);
});

test('키워드 규칙과 한 줄 평을 검사한다', async ({ page }) => {
  await mockFeedback(page);
  await page.goto('/write-review?roomId=31');
  const section = interviewee(page, '차분한 수달');
  const comment = section.getByLabel('한 줄 평 (선택)');
  await section.getByText('근거가 부족해요', { exact: true }).click();
  await section.getByText('없어요', { exact: true }).click();
  await expect(section.getByLabel('근거가 부족해요')).not.toBeChecked();
  await comment.fill('가'.repeat(101));
  await expect(
    section.getByText('한 줄 평은 100자 이내로 작성해주세요.'),
  ).toBeVisible();
  for (const word of ['시발', '바보멍청이똥개']) {
    await comment.fill(word);
    await expect(comment).toHaveAttribute('aria-invalid', 'true');
  }
  await section.getByText('구체적인 사례', { exact: true }).click();
  await fill(page, '씩씩한 토끼');
  // 키워드를 다 골랐으면 팝업 없이 고칠 한 줄 평으로 옮긴다.
  await page.getByRole('button', { name: '제출하기' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(comment).toBeFocused();
  await comment.fill('첫 줄\n둘째 줄');
  await expect(comment).toHaveValue('첫 줄 둘째 줄');
  await comment.fill('전달력\t좋아요');
  await expect(comment).toHaveValue('전달력 좋아요');
});

test('작성 중인 평가표는 브라우저에 자동 저장하고 이탈 전에 확인한다', async ({
  page,
}) => {
  await mockFeedback(page);
  await page.goto('/write-review?roomId=31');
  const comment = interviewee(page, '씩씩한 토끼').getByLabel(
    '한 줄 평 (선택)',
  );
  await fill(page, '차분한 수달');
  await comment.fill('두 번째 면접자의 의견');
  await page.reload();
  await expect(comment).toHaveValue('두 번째 면접자의 의견');
  await expect(
    interviewee(page, '차분한 수달').getByLabel('없어요'),
  ).toBeChecked();
  await page.getByRole('button', { name: '로비로 돌아가기' }).click();
  const leave = page.getByRole('dialog', { name: '피드백을 나중에 남길까요?' });
  await expect(leave).toContainText('오늘 자정');
  await leave.getByRole('button', { name: '계속 작성하기' }).click();
  await expect(leave).toBeHidden();
  // 홈 로고처럼 다른 곳으로 나가도 같은 확인을 거쳐 그곳으로 간다.
  await page.getByRole('link', { name: 'MOING 홈' }).click();
  // 로그인한 회원은 홈에 도착하면 바로 로비로 이동한다.
  await Promise.all([
    page.waitForURL('/'),
    leave.getByRole('button', { name: '로비로 가기' }).click(),
  ]);
  await expect(page).toHaveURL('/lobby');
  await page.goto('/write-review?roomId=31');
  await expect(comment).toHaveValue('두 번째 면접자의 의견');
});

test('로비로 나간 면접관이 마이페이지의 면접 기록에서 자유방 초안을 이어 쓴다', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-03T19:00:00+09:00') });
  await disableWebGL(page);
  await mockFeedback(page);
  await page.routeWebSocket(/\/ws\/lobby\?ticket=/, () => {});
  await page.route('**/api/v1/members/me/*', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  const booking = {
    id: 501,
    role: 'INTERVIEWER',
    status: 'ATTENDED',
    room: {
      id: 31,
      title: '개발 자유방',
      scheduleType: 'ON_DEMAND',
      status: 'FINISHED',
      startsAt: null,
      endsAt: '2026-12-03T18:50:00+09:00',
    },
  };
  await page.route('**/api/v1/reservations*', (route) =>
    route.fulfill({ json: { items: [booking] } }),
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type()))
      errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto('/write-review?roomId=31');
  await fill(page, '차분한 수달');
  const comment = interviewee(page, '씩씩한 토끼').getByLabel(
    '한 줄 평 (선택)',
  );
  await comment.fill('사례가 구체적이었어요');
  await page.getByRole('button', { name: '로비로 돌아가기' }).click();
  await page.getByRole('button', { name: '로비로 가기' }).click();
  await expect(page).toHaveURL('/lobby');
  await page.getByRole('link', { name: '마이페이지' }).click();
  await page.getByRole('link', { name: '면접 기록', exact: true }).click();
  const resume = page.getByRole('link', { name: '피드백 이어 쓰기' });
  await expect(resume).toHaveAttribute('href', '/write-review?roomId=31');
  await resume.click();
  await expect(comment).toHaveValue('사례가 구체적이었어요');
  await expect(
    interviewee(page, '차분한 수달').getByLabel('없어요'),
  ).toBeChecked();
  expect(errors).toEqual([]);
});

test('미제출 평가표만 마감 전까지 보여 주고 현황 조회 실패 시 다시 시도한다', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-03T23:59:00+09:00') });
  await mockRoomAccess(page);
  const booking = (id: number) => ({
    id: id + 100,
    role: 'INTERVIEWER',
    status: 'ATTENDED',
    room: {
      id,
      title: `면접방 ${id}`,
      status: 'FINISHED',
      scheduleType: 'REGULAR',
      startsAt: '2026-12-03T18:00:00+09:00',
      endsAt: '2026-12-03T18:50:00+09:00',
    },
  });
  await page.route('**/api/v1/reservations?status=ATTENDED', (route) =>
    route.fulfill({
      json: {
        items: [
          booking(31),
          booking(32),
          booking(33),
          { ...booking(34), role: 'INTERVIEWEE' },
          {
            ...booking(35),
            room: { ...booking(35).room, status: 'IN_PROGRESS' },
          },
          {
            ...booking(36),
            room: {
              ...booking(36).room,
              startsAt: '2026-12-02T23:00:00+09:00',
              endsAt: '2026-12-02T23:50:00+09:00',
            },
          },
        ],
      },
    }),
  );
  const queried = new Set<string>();
  let fail = true;
  await page.route('**/interview-rooms/*/evaluations', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-2) ?? '';
    queried.add(id);
    if (id === '31' && fail) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({
      json: {
        deadline:
          id === '33'
            ? '2026-12-03T23:58:59+09:00'
            : '2026-12-03T23:59:59+09:00',
        interviewees: [
          { intervieweeId: 1, submitted: true },
          { intervieweeId: 2, submitted: id === '32' },
        ],
      },
    });
  });
  await page.goto('/my-page/records');
  const retry = page.getByRole('button', { name: '다시 시도' });
  await expect(retry).toBeVisible();
  await expect(page.getByRole('link', { name: /면접방 34/ })).toHaveCount(0);
  const resume = page.getByRole('link', { name: '피드백 이어 쓰기' });
  await expect(resume).toHaveCount(0);
  fail = false;
  await retry.click();
  await expect(page.getByRole('link', { name: /면접방 34/ })).toBeVisible();
  await expect(resume).toHaveAttribute('href', '/write-review?roomId=31');
  expect([...queried].sort()).toEqual(['31', '32', '33']);
  await page.clock.fastForward(60_000);
  await expect(resume).toHaveCount(0);
  await expect(page.getByRole('link', { name: /면접방 34/ })).toBeVisible();
});

test('새로고침이 마감을 늦추지 않고, 마감되면 제출할 수 없다고 안내한다', async ({
  page,
}) => {
  await page.clock.install();
  await mockFeedback(page);
  await page.goto('/write-review?roomId=31');
  await expect(page.getByRole('timer')).toBeVisible();
  await page.clock.fastForward(240_000);
  await page.reload();
  await expect(page.getByRole('timer')).toContainText(/0[01]:/);
  await page.clock.fastForward(61_000);
  const expired = page.getByRole('dialog', { name: /시간이 종료/ });
  await expect(expired).toContainText('자정까지');
  await expect(expired).not.toContainText('자동');
  await expect(page.getByRole('button', { name: '제출하기' })).toBeDisabled();
  await page.reload();
  await expect(expired).toBeVisible();
  await expired.getByRole('button', { name: '로비로 돌아가기' }).click();
  await expect(page).toHaveURL('/lobby');
});

test('전원을 확인 후 한 번에 제출하면 면접권 지급을 안내하고 로비로 돌아간다', async ({
  page,
}) => {
  await mockFeedback(page);
  await page.goto('/write-review?roomId=31');
  await fill(page, '차분한 수달');
  await fill(page, '씩씩한 토끼');
  await expect(page.getByText('2 / 2명')).toBeVisible();
  await page.getByRole('button', { name: '제출하기' }).click();
  const confirm = page.getByRole('dialog', { name: '평가를 모두 마쳤나요?' });
  await confirm.getByRole('button', { name: '계속 작성하기' }).click();
  await expect(confirm).toBeHidden();
  await page.getByRole('button', { name: '제출하기' }).click();
  await confirm.getByRole('button', { name: '제출하기' }).click();
  const reward = page.getByRole('dialog', { name: /면접권 1장을 지급합니다/ });
  await expect(reward).toContainText('+1장');
  await expect(reward).toContainText('4장');
  await expect(reward).not.toContainText('다음 레벨');
  await reward.getByRole('button', { name: '로비로 돌아가기' }).click();
  await expect(page).toHaveURL('/lobby');
  await page.goto('/write-review?roomId=31');
  await expect(page.getByText('이미 제출한 피드백이에요.')).toHaveCount(2);
  await expect(page.getByRole('button', { name: '제출 완료' })).toBeDisabled();
});

test('평가 주소를 직접 열어도 로그인과 면접 정보 없이 예시 평가를 시작하지 않는다', async ({
  page,
}) => {
  for (const path of ['/write-review', '/received-review']) {
    await page.goto(path);
    await expect(
      page.getByRole('link', { name: '로그인 후 확인해 주세요.' }),
    ).toHaveAttribute('href', '/login');
  }
  await mockRoomAccess(page);
  for (const path of ['/write-review', '/received-review']) {
    await page.goto(path);
    await expect(
      page.getByText('조회할 면접 정보를 찾을 수 없어요.'),
    ).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
  }
});
