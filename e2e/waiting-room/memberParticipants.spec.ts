import { expect } from '@playwright/test';
import { test } from '../support/contract.ts';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import {
  mockReservationSeats,
  mockRoomAccess,
  passMicTest,
} from '../support/memberRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

test('대기실 참가자 목록은 모든 역할을 보여 주고, 상태 배지는 내 마이크 확인만 띄운다', async ({
  page,
}) => {
  await disableWebGL(page);
  await mockRoomAccess(page);
  await mockReservationSeats(page, 2, 2, 'INTERVIEWEE', 'RESERVED');
  await installFakeMicrophone(page);
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    ws.onMessage((raw) => {
      if (JSON.parse(String(raw)).type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'interviewer-1',
            nickname: '단단한 곰',
            role: 'INTERVIEWER',
            avatar: '1',
            state: 'CONNECTED',
          },
          {
            participantId: 'self',
            nickname: '차분한 수달',
            role: 'INTERVIEWEE',
            avatar: '1',
            state: 'CONNECTED',
          },
          {
            participantId: 'interviewer-2',
            nickname: '느긋한 여우',
            role: 'INTERVIEWER',
            avatar: '2',
            state: 'RECONNECTING',
          },
          {
            participantId: 'interviewee-2',
            nickname: '조용한 고래',
            role: 'INTERVIEWEE',
            avatar: '2',
            state: 'CONNECTED',
          },
        ],
      });
      send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
    });
  });
  await page.goto('/interviews/31/waiting-room');

  const panel = page.getByRole('region', { name: '참가자' });
  await expect(panel).toContainText('4 / 4');
  // 나를 맨 앞에 두고 면접자, 면접관 순이다. 다른 사람의 준비 상태는 서버가 보내지 않아 배지가 없다.
  await expect(panel.getByRole('listitem')).toHaveText([
    /^차분한 수달 \(나\)\s*면접자\s*마이크 확인중$/,
    /^조용한 고래\s*면접자$/,
    /^단단한 곰\s*면접관$/,
    /^느긋한 여우\s*면접관\s*재접속 중$/,
  ]);

  const portraits = [
    '/images/signup/boyProfile.png',
    '/images/signup/girlProfile.png',
    '/images/kimDaeriProfile.png',
    '/images/interviewerFemaleProfile.png',
  ];
  for (const [index, src] of portraits.entries()) {
    const image = panel.getByRole('listitem').nth(index).locator('img');
    await expect(image).toHaveAttribute('src', src);
    await expect(image).toHaveJSProperty('complete', true);
    await expect(image).not.toHaveJSProperty('naturalWidth', 0);
  }

  await passMicTest(page);
  await expect(panel.getByRole('listitem').first()).toHaveText(
    /^차분한 수달 \(나\)\s*면접자\s*준비 완료$/,
  );
  await expect(panel.getByText('준비 완료')).toHaveCount(1);
});

for (const [interviewees, interviewers, role] of [
  [1, 1, 'INTERVIEWEE'],
  [1, 2, 'INTERVIEWER'],
  [2, 1, 'INTERVIEWEE'],
] as const) {
  test(`실제 방 정원 ${interviewees}:${interviewers}을 대기실과 면접실에서 표시한다`, async ({
    page,
  }) => {
    await disableWebGL(page);
    await mockRoomAccess(page);
    await mockReservationSeats(
      page,
      interviewees,
      interviewers,
      role,
      'RESERVED',
    );
    await installFakeMicrophone(page);
    let advance: () => void = () => {};
    await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
      const send = (type: string, payload: object) =>
        ws.send(JSON.stringify({ type, payload }));
      advance = () =>
        send('interview.state', {
          stage: 'INTERVIEWING',
          seatedParticipantIds: ['self'],
        });
      ws.onMessage((raw) => {
        if (JSON.parse(String(raw)).type !== 'room.join') return;
        send('room.joined', { participantId: 'self' });
        send('room.participants', {
          participants: [
            {
              participantId: 'self',
              nickname: '회원',
              role,
              avatar: '1',
              state: 'CONNECTED',
            },
          ],
        });
        send('interview.state', { stage: 'WAITING', seatedParticipantIds: [] });
      });
    });
    await page.goto('/interviews/31/waiting-room');
    const panel = page.getByRole('region', { name: '참가자' });
    const count = `1 / ${interviewees + interviewers}`;
    await expect(panel).toContainText(count);
    await passMicTest(page);
    advance();
    await expect(
      page.getByRole('heading', { name: '면접 진행 중' }),
    ).toBeAttached();
    await expect(panel).toContainText(count);
  });
}
