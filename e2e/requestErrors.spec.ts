import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';

test('한 서류를 못 읽으면 본문 전체를 교체하고 저장 실패 후에는 초안을 보존한다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  let reads = 0,
    writes = 0;
  let content = '기존 내용';
  await page.route('**/members/me/**', (route) => {
    const request = route.request();
    if (!request.url().includes('cover-letters'))
      return route.fulfill({ json: { items: [] } });
    if (request.method() === 'GET') {
      if (++reads <= 3) return route.fulfill({ status: 502 });
      return route.fulfill({ json: { items: [{ id: 3, content }] } });
    }
    expect(request.url()).toMatch(/cover-letters\/3$/);
    if (++writes === 1) return route.fulfill({ status: 502 });
    content = request.postDataJSON().content;
    return route.fulfill({ json: { id: 3, content } });
  });
  await page.goto('/my-page');
  await expect(
    page.getByRole('heading', { name: '정보를 불러오지 못했어요.' }),
  ).toBeVisible();
  expect(reads).toBe(3);
  await expect(page.locator('header [aria-current]').first()).toHaveText(
    '마이페이지',
  );
  await expect(
    page.getByRole('navigation', { name: '마이페이지 메뉴' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: '내 정보' })).toHaveCount(0);
  await expect(page.getByText('작성 전')).toHaveCount(0);
  await page.getByRole('button', { name: '다시 시도' }).click();
  const field = page.getByRole('textbox', { name: '자기소개서', exact: true });
  await expect(field).toHaveValue(content);
  await field.fill('작성한 내용');
  await page
    .locator('section')
    .filter({ has: field })
    .last()
    .getByRole('button', { name: '저장' })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('변경하지 못했어요.');
  await expect(field).toHaveValue('작성한 내용');
  expect(writes).toBe(1);
  await page
    .locator('section')
    .filter({ has: field })
    .last()
    .getByRole('button', { name: '저장' })
    .click();
  await expect(page.getByText('저장했어요.')).toBeVisible();
  await expect(field).toHaveValue('작성한 내용');
  expect(content).toBe('작성한 내용');
  expect(writes).toBe(2);
});

test('예약 모달의 본문만 다시 읽고 면접관 선택과 뒤로 가기를 유지한다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  const roles: string[] = [];
  await page.route('**/api/v1/interview-rooms?*', (route) => {
    roles.push(new URL(route.request().url()).searchParams.get('role') ?? '');
    return roles.length === 1
      ? route.fulfill({ status: 403, json: {} })
      : route.fulfill({ json: { items: [] } });
  });
  await page.goto('/lobby/booking');
  await page.getByRole('button', { name: '면접관', exact: true }).click();
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  await page.getByRole('button', { name: '확인', exact: true }).click();
  const modal = page.getByRole('dialog');
  await expect(modal.getByRole('alert')).toContainText(
    '면접방을 불러오지 못했어요.',
  );
  await expect(
    modal.getByRole('heading', { name: /원하는 시간대/ }),
  ).toBeVisible();
  await expect(modal.getByText('오늘 열린 면접방이 없어요')).toHaveCount(0);
  await modal.getByRole('button', { name: '다시 시도' }).click();
  await expect(
    modal.getByRole('table', { name: '면접관 면접방' }),
  ).toBeVisible();
  expect(roles).toEqual(['INTERVIEWER', 'INTERVIEWER']);
  await modal.getByRole('button', { name: '뒤로' }).click();
  await expect(
    modal.getByRole('button', { name: '면접관', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('응답만 잃은 신규 자기소개서를 확인할 수 없으면 재전송하지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  let writes = 0;
  let verify = false;
  const content = '전송 도중 연결이 끊긴 자기소개서';
  await page.route('**/members/me/**', (route) => {
    if (!route.request().url().includes('cover-letters'))
      return route.fulfill({ json: { items: [] } });
    if (route.request().method() === 'POST') {
      writes++;
      return route.fulfill({ status: 502 });
    }
    if (writes && !verify) return route.fulfill({ status: 503 });
    return route.fulfill({
      json: { items: writes ? [{ id: 31, content }] : [] },
    });
  });
  await page.goto('/my-page');
  const field = page.getByRole('textbox', { name: '자기소개서', exact: true });
  await field.fill(content);
  const save = page
    .locator('section')
    .filter({ has: field })
    .last()
    .getByRole('button', { name: '저장' });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('변경하지 못했어요.');
  const check = page.waitForResponse(
    (r) => r.status() === 503 && r.url().includes('cover-letters'),
  );
  await save.click();
  await check;
  await expect(save).toBeEnabled();
  await expect(field).toHaveValue(content);
  verify = true;
  await save.click();
  await expect(page.getByText('저장했어요.')).toBeVisible();
  expect(writes).toBe(1);
});

function availableRoom() {
  return {
    id: 31,
    title: '인성면접 A룸',
    status: 'OPEN',
    startsAt: new Date(Date.now() + 3 * 3600_000).toISOString(),
    endsAt: new Date(Date.now() + 4 * 3600_000).toISOString(),
    myReservationId: null,
    seats: {
      INTERVIEWEE: { remaining: 1, total: 2 },
      INTERVIEWER: { remaining: 1, total: 2 },
    },
  };
}

test('예약 마감으로 방이 목록에서 사라져도 실패 안내가 남는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  const room = availableRoom();
  let attempts = 0;
  await page.route('**/api/v1/interview-rooms?*', (route) =>
    route.fulfill({ json: { items: attempts ? [] : [room] } }),
  );
  await page.route('**/api/v1/reservations', (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({ json: { items: [] } });
    attempts++;
    return route.fulfill({ status: 409, json: { code: 'ROOM_FULL' } });
  });
  await page.goto('/lobby/booking');
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  await page
    .getByRole('table')
    .getByRole('button', { name: '예약하기' })
    .click();
  await page
    .getByRole('dialog')
    .last()
    .getByRole('button', { name: '예약하기' })
    .click();
  await expect(page.getByText('오늘 열린 면접방이 없어요')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText(
    '선택한 역할의 자리가 마감됐어요.',
  );
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0);
  expect(attempts).toBe(1);
});

test('예약 응답을 잃은 뒤 목록 확인이 안 되면 보류하고 확인된 예약은 다시 보내지 않는다', async ({
  page,
}) => {
  await mockRoomAccess(page);
  const room = availableRoom();
  let posts = 0;
  let available = true;
  const saved = {
    id: 501,
    room,
    role: 'INTERVIEWEE',
    status: 'RESERVED',
    waitingRoomOpensAt: room.startsAt,
    cancelableUntil: room.startsAt,
  };
  await page.route('**/api/v1/interview-rooms?*', (route) =>
    route.fulfill({ json: { items: [room] } }),
  );
  await page.route('**/api/v1/reservations', (route) => {
    if (route.request().method() === 'GET')
      return available
        ? route.fulfill({ json: { items: posts ? [saved] : [] } })
        : route.fulfill({ status: 503 });
    posts++;
    return route.fulfill({ status: 502 });
  });
  await page.goto('/lobby/booking');
  await page.getByRole('button', { name: '역할 선택 완료' }).click();
  async function request() {
    await page
      .getByRole('table')
      .getByRole('button', { name: '예약하기' })
      .click();
    await page
      .getByRole('dialog')
      .last()
      .getByRole('button', { name: '예약하기' })
      .click();
  }
  await request();
  await expect(page.getByRole('alert')).toContainText(
    '처리 여부를 확인하지 못했어요',
  );
  available = false;
  const blocked = page.waitForResponse(
    (r) => r.status() === 503 && r.url().endsWith('/reservations'),
  );
  await request();
  await blocked;
  await expect(page.getByRole('alert')).toContainText(
    '처리 여부를 확인하지 못했어요',
  );
  available = true;
  await request();
  await expect(
    page.getByRole('dialog', { name: '면접 예약이 완료됐어요' }),
  ).toBeVisible();
  expect(posts).toBe(1);
});
