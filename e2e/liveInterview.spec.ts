import { expect } from '@playwright/test';
import { test } from './support/contract.ts';
import { mockRoomAccess } from './support/memberRoom.ts';

for (const role of ['INTERVIEWEE', 'INTERVIEWER']) {
  test(`applies room snapshots and sends actions as ${role}`, async ({
    page,
  }) => {
    await mockRoomAccess(page);
    const received: string[] = [];
    await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      const participants = [
        {
          participantId: 'self',
          nickname: 'Member',
          avatar: '1',
          role,
          ready: false,
          state: 'CONNECTED',
        },
        {
          participantId: 'other',
          nickname: 'Candidate',
          avatar: '2',
          role: 'INTERVIEWEE',
          ready: false,
          state: 'CONNECTED',
        },
      ];
      const stage = (stage: string, extra: object = {}) =>
        send('interview.state', { stage, seatedParticipantIds: [], ...extra });
      ws.onMessage((raw) => {
        const { type, payload } = JSON.parse(String(raw));
        received.push(type);
        switch (type) {
          case 'room.join':
            send('room.joined', { participantId: 'self' });
            send('room.participants', { participants });
            stage('WAITING');
            break;
          case 'room.setReady':
            expect(payload.ready).toBe(true);
            stage(role === 'INTERVIEWER' ? 'INTERVIEWING' : 'SEATING');
            break;
          case 'interview.sit':
            stage('INTERVIEWING', { seatedParticipantIds: ['self'] });
            break;
          case 'interview.askQuestion':
            expect(payload).toEqual({
              targetParticipantId: 'other',
              text: 'Example question',
            });
            stage('INTERVIEWING', { currentQuestion: payload });
            break;
          case 'interview.advanceStage':
            expect(payload.expectedStage).toBe('INTERVIEWING');
            stage('FINISHED');
            break;
        }
      });
    });
    await page.goto('/interviews/31/waiting-room');
    const scene = page.getByRole('region', { name: '3D 면접장' });
    await expect(scene).toHaveCount(0);
    await page.getByRole('button', { name: '준비 완료' }).click();
    await expect(scene).toBeVisible();
    if (role === 'INTERVIEWEE') {
      await page.getByRole('button', { name: '앉기' }).click();
      await expect(
        page.getByRole('heading', { name: '면접 진행 중' }),
      ).toBeVisible();
      await expect(scene).toBeVisible();
      await expect(
        page.getByRole('button', { name: '면접 종료하기' }),
      ).toHaveCount(0);
    } else {
      await page
        .getByRole('textbox', { name: '질문' })
        .fill('Example question');
      await page.getByRole('button', { name: '질문 보내기' }).click();
      await expect(
        scene.getByText('Candidate · Example question'),
      ).toBeVisible();
      await page.getByRole('button', { name: '면접 종료하기' }).click();
      await expect(scene).toHaveCount(0);
      await expect(
        page.getByRole('link', { name: '평가 작성하기' }),
      ).toHaveAttribute('href', '/write-review?roomId=31');
    }
    expect(received).toContain('room.setReady');
  });
}

test('uses the realtime-dev interview stage for questions and completion', async ({
  browser,
  baseURL,
}) => {
  test.skip(
    process.env.E2E_REALTIME_DEV !== '1',
    'Requires local realtime-dev.',
  );
  test.setTimeout(90_000);
  expect(new URL(process.env.VITE_REALTIME_URL ?? '').hostname).toBe(
    '127.0.0.1',
  );
  const roomId = String(Date.now());
  const contexts = await Promise.all(
    ['m1', 'm3', 'm4'].map(() => browser.newContext({ baseURL })),
  );
  try {
    const errors: string[] = [];
    const pages = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    await Promise.all(
      pages.map(async (page, index) => {
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('response', (response) => {
          if (response.status() >= 400) errors.push(String(response.status()));
        });
        await mockRoomAccess(page, ['m1', 'm3', 'm4'][index]);
        await page.goto(`/interviews/${roomId}/waiting-room`);
        await expect(
          page.getByRole('heading', { name: '대기 중' }),
        ).toBeVisible();
      }),
    );
    const [interviewer, ...candidates] = pages;
    await Promise.all(
      candidates.map((page) =>
        page.getByRole('button', { name: '앉기' }).click({ timeout: 45_000 }),
      ),
    );
    await interviewer
      .getByRole('textbox', { name: '질문' })
      .fill('Example question');
    await interviewer.getByRole('button', { name: '질문 보내기' }).click();
    await expect(
      candidates[0].getByRole('heading', { name: 'Example question' }),
    ).toBeVisible();
    await interviewer.getByRole('button', { name: '면접 종료하기' }).click();
    await expect(
      interviewer.getByRole('link', { name: '평가 작성하기' }),
    ).toHaveAttribute('href', `/write-review?roomId=${roomId}`);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
