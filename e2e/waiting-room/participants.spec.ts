import { expect, test } from '@playwright/test';
import { installFakeMicrophone } from '../support/fakeMicrophone.ts';
import { enterWaitingRoom, finishMicTest } from '../support/waitingRoom.ts';

/** 역할마다 대기실 참가자 목록에 보여야 하는 사람. 나는 맨 앞에 있다. */
const roomMembers = {
  interviewer: {
    label: '면접관',
    otherLabel: '면접자',
    names: ['차분한 수달 (나)', '단단한 곰'],
  },
  interviewee: {
    label: '면접자',
    otherLabel: '면접관',
    names: ['차분한 수달 (나)', '조용한 고래'],
  },
} as const;

for (const role of ['interviewer', 'interviewee'] as const) {
  const { label, otherLabel, names } = roomMembers[role];

  test(`${label} 대기실 참가자 목록에는 ${label}만 보인다`, async ({
    page,
  }) => {
    await installFakeMicrophone(page);
    await enterWaitingRoom(page, role);
    await finishMicTest(page);

    // 대기실이 역할마다 따로 있어서 정원도 역할별 정원(2명)이다.
    const panel = page.getByRole('region', { name: '참가자' });
    await expect(panel).toContainText('2 / 2');
    const members = panel.getByRole('listitem');
    await expect(members).toHaveCount(names.length);
    for (const [index, name] of names.entries()) {
      await expect(members.nth(index)).toContainText(name);
      await expect(members.nth(index)).toContainText(label);
    }
    await expect(panel.getByText(otherLabel, { exact: true })).toHaveCount(0);
  });
}
