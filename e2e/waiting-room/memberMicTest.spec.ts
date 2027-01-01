import { expect, type Page } from '@playwright/test';
import { test } from '../support/contract.ts';
import {
  type FakeMicMode,
  installFakeMicrophone,
  setFakeMicMode,
} from '../support/fakeMicrophone.ts';
import { mockRoomAccess, passMicTest } from '../support/memberRoom.ts';
import { micTestDialog, voiceReviewDialog } from '../support/waitingRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

async function openWaitingRoom(
  page: Page,
  mic: FakeMicMode,
  role: 'INTERVIEWEE' | 'INTERVIEWER' = 'INTERVIEWEE',
  avatar: '1' | '2' = '1',
) {
  const sent: string[] = [];
  await disableWebGL(page);
  await mockRoomAccess(page);
  await installFakeMicrophone(page, mic);
  let setStage: (stage: string) => void = () => {
    throw new Error('대기실 연결 전');
  };
  await page.routeWebSocket(/\/ws\?ticket=/, (ws) => {
    const send = (type: string, payload: object) =>
      ws.send(JSON.stringify({ type, payload }));
    setStage = (stage) =>
      send('interview.state', { stage, seatedParticipantIds: [] });
    ws.onMessage((raw) => {
      const { type } = JSON.parse(String(raw));
      sent.push(type);
      if (type !== 'room.join') return;
      send('room.joined', { participantId: 'self' });
      send('room.participants', {
        participants: [
          {
            participantId: 'self',
            nickname: '회원',
            role,
            avatar,
            state: 'CONNECTED',
          },
        ],
      });
      setStage('WAITING');
    });
  });
  await page.goto('/interviews/31/waiting-room');
  return { sent, setStage: (stage: string) => setStage(stage) };
}

test('면접관은 대기실과 착석 단계에서 방 배정 아바타를 보고 종료하면 완료 이미지를 본다', async ({
  page,
}) => {
  const { setStage } = await openWaitingRoom(
    page,
    'granted',
    'INTERVIEWER',
    '2',
  );
  const portrait = '/images/interviewerFemaleProfile.png';
  const panel = page.getByRole('region', { name: '참가자' });
  await expect(micTestDialog(page)).toBeVisible();
  await expect(panel.locator('img')).toHaveAttribute('src', portrait);
  setStage('SEATING');
  await expect(page.getByRole('region', { name: '3D 면접장' })).toBeVisible();
  await expect(panel.locator('img')).toHaveAttribute('src', portrait);
  setStage('FINISHED');
  const end = page.getByRole('dialog', { name: '수고했어요, 면접 끝!' });
  await expect(end.locator('img')).toHaveAttribute(
    'src',
    /\/interviewComplete-[\w-]+\.gif$/,
  );
});

test('면접관도 마이크 테스트와 목소리 확인, 다시 하기에서 모군이를 본다', async ({
  page,
}) => {
  await openWaitingRoom(page, 'granted', 'INTERVIEWER', '2');
  const portrait = '/images/signup/boyProfile.png';
  const capture = micTestDialog(page);
  const review = voiceReviewDialog(page);
  await expect(capture.locator('img')).toHaveAttribute('src', portrait);
  await capture.getByRole('button', { name: '완료', exact: true }).click();
  await expect(review.locator('img')).toHaveAttribute('src', portrait);
  await review.getByRole('button', { name: '다시 하기' }).click();
  await expect(capture.locator('img')).toHaveAttribute('src', portrait);
});

test('입장하면 마이크 체크가 바로 시작되고, 건너뛸 수 없으며 완료로 녹음을 끝낸 뒤 다시 하거나 완료한다', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) errors.push(msg.text());
  });
  const { sent } = await openWaitingRoom(page, 'granted');
  const micTest = micTestDialog(page);
  // 시작 버튼 없이 입장하자마자 녹음을 시작한다.
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  expect(sent).not.toContain('room.completeMicCheck');
  await expect(
    page.getByRole('button', { name: '마이크 테스트 시작' }),
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: '나중에 하기' })).toHaveCount(
    0,
  );
  // Esc로도 닫히지 않는다.
  await page.keyboard.press('Escape');
  await expect(micTest).toBeVisible();
  await expect(page.getByRole('button', { name: '나중에 하기' })).toHaveCount(
    0,
  );
  await micTest.getByRole('button', { name: '완료', exact: true }).click();

  const review = voiceReviewDialog(page);
  await expect(
    review.getByRole('button', { name: '목소리 재생' }),
  ).toBeVisible();
  expect(sent).not.toContain('room.completeMicCheck');
  await review.getByRole('button', { name: '다시 하기' }).click();
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await micTest.getByRole('button', { name: '완료', exact: true }).click();
  await review.getByRole('button', { name: '완료', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect
    .poll(() => sent.filter((type) => type === 'room.completeMicCheck').length)
    .toBe(1);
  expect(errors).toEqual([]);
});

test('연결된 마이크가 없으면 완료를 막고, 마이크를 연결하면 자동으로 다시 듣는다', async ({
  page,
}) => {
  await openWaitingRoom(page, 'missing');
  const micTest = micTestDialog(page);
  await expect(micTest.getByText('연결된 마이크가 없어요')).toBeVisible();
  await expect(
    micTest.getByText('마이크를 연결하면 자동으로 인식돼요'),
  ).toBeVisible();
  const complete = micTest.getByRole('button', { name: '완료', exact: true });
  await expect(complete).toBeDisabled();

  await setFakeMicMode(page, 'granted');
  await page.evaluate(() =>
    navigator.mediaDevices.dispatchEvent(new Event('devicechange')),
  );
  await expect(micTest.getByText('듣고 있어요')).toBeVisible();
  await expect(micTest.getByText('연결된 마이크가 없어요')).toHaveCount(0);
  await expect(complete).toBeEnabled();
});

for (const role of ['INTERVIEWEE', 'INTERVIEWER'] as const) {
  test(`${role}: 답변 녹음은 동의 팝업에서 고른 대로 체크되고, 목소리 확인 화면에서도 유지된다`, async ({
    page,
  }) => {
    await openWaitingRoom(page, 'granted', role);
    const micTest = micTestDialog(page);
    const checkbox = micTest.getByRole('checkbox', {
      name: /내 답변 녹음으로 기록하기/,
    });
    await expect(
      micTest.getByText('내 답변 녹음으로 기록하기', { exact: true }),
    ).toBeVisible();
    await expect(checkbox).toHaveAccessibleDescription(
      '면접 후 질문카드에서 내 답변을 다시 들을 수 있어요(선택)',
    );
    await expect(checkbox).not.toBeChecked();

    const consent = page.getByRole('dialog', {
      name: '이번 면접, 내 답변을 녹음할까요?',
    });
    await checkbox.click();
    await expect(consent).toContainText(
      '면접 중 내 목소리만 녹음돼요. 녹음 파일은 나만 들을 수 있어요.',
    );
    await expect(micTest).toBeHidden();
    await consent.getByRole('button', { name: '녹음하지 않음' }).click();
    await expect(checkbox).not.toBeChecked();

    await checkbox.click();
    await consent.getByRole('button', { name: '녹음하기' }).click();
    await expect(checkbox).toBeChecked();
    // 체크를 풀 때는 묻지 않는다.
    await checkbox.click();
    await expect(consent).toBeHidden();
    await expect(checkbox).not.toBeChecked();

    // 목소리 확인 화면에서 동의해도 같은 값이 남는다.
    await micTest.getByRole('button', { name: '완료', exact: true }).click();
    const review = voiceReviewDialog(page);
    const reviewCheckbox = review.getByRole('checkbox');
    await reviewCheckbox.click();
    await consent.getByRole('button', { name: '녹음하기' }).click();
    await expect(reviewCheckbox).toBeChecked();
    await review.getByRole('button', { name: '완료', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test('마이크 권한을 거부하면 건너뛸 수 없고, 다시 테스트 하기나 브라우저 설정 변경으로 다시 연결한다', async ({
  page,
}) => {
  // 브라우저 설정에서 권한을 바꾸는 상황을 흉내 내려고 권한 조회를 가짜로 둔다.
  await page.addInitScript(() => {
    let state: PermissionState = 'denied';
    const status = new EventTarget();
    Object.defineProperty(status, 'state', { get: () => state });
    navigator.permissions.query = async () => status as PermissionStatus;
    Reflect.set(window, '__allowMic', () => {
      state = 'granted';
      status.dispatchEvent(new Event('change'));
    });
  });
  await openWaitingRoom(page, 'denied');
  const permission = page.getByRole('dialog', {
    name: '마이크 권한이 꺼져 있어요',
  });
  await expect(permission).toContainText(
    '면접에 참여하려면 마이크가 꼭 필요해요.',
  );
  await expect(permission.getByRole('listitem')).toHaveText([
    /주소창 왼쪽 자물쇠 아이콘을 눌러요/,
    /마이크를 “허용”으로 바꿔요/,
    /아래 버튼으로 다시 확인해요/,
  ]);
  await expect(permission.getByRole('button')).toHaveText(['다시 테스트 하기']);
  await page.keyboard.press('Escape');
  await expect(permission).toBeVisible();

  // 아직 거부 상태면 다시 눌러도 안내가 남는다.
  await permission.getByRole('button', { name: '다시 테스트 하기' }).click();
  await expect(permission).toBeVisible();

  // 설정에서 허용으로 바꾸면 버튼 없이도 바로 마이크 테스트로 돌아간다.
  await setFakeMicMode(page, 'granted');
  await page.evaluate(() => Reflect.get(window, '__allowMic')());
  await expect(permission).toBeHidden();
  await expect(micTestDialog(page).getByText('듣고 있어요')).toBeVisible();
});

test('마이크 권한 조회 결과가 이미 허용이면 변경 이벤트 없이 다시 연결한다', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const promise = new Promise<PermissionStatus>((resolve) => {
      Reflect.set(window, '__resolveMicPermission', () => {
        resolve(
          Object.assign(new EventTarget(), {
            name: 'microphone',
            state: 'granted' as const,
            onchange: null,
          }),
        );
      });
    });
    navigator.permissions.query = () => promise;
  });
  await openWaitingRoom(page, 'denied');
  const permission = page.getByRole('dialog', {
    name: '마이크 권한이 꺼져 있어요',
  });
  await expect(permission).toBeVisible();

  await setFakeMicMode(page, 'granted');
  await page.evaluate(() => Reflect.get(window, '__resolveMicPermission')());
  await expect(permission).toBeHidden();
  await expect(micTestDialog(page).getByText('듣고 있어요')).toBeVisible();
});

test('마이크 체크를 마치면 마이크가 꺼진 채 들어오고, 하단 독에서 켜고 끈다', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('websocket', (ws) =>
    ws.on('framesent', ({ payload }) =>
      sent.push(JSON.parse(String(payload)).type),
    ),
  );
  await openWaitingRoom(page, 'granted');
  await passMicTest(page);
  const trackEnabled = () =>
    page.evaluate(
      () => (Reflect.get(window, '__fakeMicTrack') as MediaStreamTrack).enabled,
    );
  const dock = page.getByRole('button', { name: '마이크', exact: true });
  await expect(page.getByText('마이크 꺼짐')).toBeVisible();
  expect(await trackEnabled()).toBe(false);

  await dock.click();
  await expect(page.getByText('마이크 켜짐')).toBeVisible();
  expect(await trackEnabled()).toBe(true);
  // 독 버튼은 마이크 테스트를 다시 열지 않는다.
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await dock.click();
  await expect(page.getByText('마이크 꺼짐')).toBeVisible();
  expect(await trackEnabled()).toBe(false);
  // 대기실에서는 마이크를 켜도 음성에 참여하지 않는다.
  expect(sent).not.toContain('voice.join');
});
