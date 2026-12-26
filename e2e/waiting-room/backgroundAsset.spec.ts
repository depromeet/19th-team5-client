import { expect, test } from '@playwright/test';
import { enterWaitingRoom } from '../support/waitingRoom.ts';
import { disableWebGL } from '../support/webgl.ts';

for (const [role, image, label] of [
  ['interviewee', 'welcome.jpg', '3D 대기실을 표시할 수 없어요'],
  ['interviewer', 'welcome.jpg', '3D 면접관 대기실을 표시할 수 없어요'],
] as const) {
  test(`${role} uses the new full-stage background without WebGL`, async ({
    page,
    request,
  }) => {
    await disableWebGL(page);
    await enterWaitingRoom(page, role);
    const background = page.getByText(label, { exact: true }).locator('..');
    const stage = page.locator('main');
    await expect(background).toBeVisible();
    await expect(background).toHaveCSS('background-size', 'cover');
    await expect
      .poll(() =>
        background.evaluate(
          (element) => getComputedStyle(element).backgroundImage,
        ),
      )
      .toContain(`/waiting/${image}`);
    expect(await background.boundingBox()).toEqual(await stage.boundingBox());
    expect(
      (
        await request.get(`/models/MOING_interview_center/waiting/${image}`)
      ).ok(),
    ).toBe(true);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() => background.boundingBox())
      .toEqual(await stage.boundingBox());
  });
}
