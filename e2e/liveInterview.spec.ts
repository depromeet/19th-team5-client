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
            stage(role === 'INTERVIEWER' ? 'COMMON' : 'SEATING');
            break;
          case 'interview.sit':
            stage('COMMON', { seatedParticipantIds: ['self'] });
            break;
          case 'interview.askQuestion':
            expect(payload).toEqual({
              targetParticipantId: 'other',
              text: 'Example question',
            });
            stage('COMMON', { currentQuestion: payload });
            break;
          case 'interview.advanceStage':
            expect(payload.expectedStage).toBe('COMMON');
            stage('FINISHED');
            break;
        }
      });
    });
    await page.goto('/interviews/31/waiting-room');
    await page.getByRole('button', { name: '준비 완료' }).click();
    if (role === 'INTERVIEWEE') {
      await page.getByRole('button', { name: '착석하기' }).click();
      await expect(
        page.getByRole('heading', { name: '공통 질문' }),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: '다음 단계' })).toHaveCount(
        0,
      );
    } else {
      await page
        .getByRole('textbox', { name: '질문' })
        .fill('Example question');
      await page.getByRole('button', { name: '질문 보내기' }).click();
      await expect(
        page.getByText('Candidate · Example question'),
      ).toBeVisible();
      await page.getByRole('button', { name: '다음 단계' }).click();
      await expect(
        page.getByRole('link', { name: '평가 작성하기' }),
      ).toHaveAttribute('href', '/write-review?roomId=31');
    }
    expect(received).toContain('room.setReady');
  });
}
