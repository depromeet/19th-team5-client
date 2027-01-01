import { expect, type Locator, test } from '@playwright/test';

function sectionEdge(section: Locator, edge: 'top' | 'bottom') {
  return section.evaluate(
    (element, edge) => element.getBoundingClientRect()[edge],
    edge,
  );
}

test('휠로 위아래로 이동하면 섹션의 시작점에 정렬한다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const hero = page.locator('#top');
  const steps = page.locator('#how-it-works');

  await expect(hero).toBeInViewport();
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 550);
  await expect.poll(() => sectionEdge(steps, 'top')).toBe(0);
  await page.mouse.wheel(0, -550);
  await expect.poll(() => sectionEdge(hero, 'top')).toBe(0);

  await page.keyboard.press('PageDown');
  await expect.poll(() => sectionEdge(steps, 'top')).toBe(0);
});

test('서비스 소개 이후에도 각 섹션은 화면 상단에, 마지막 안내는 화면 하단에 정렬된다', async ({
  page,
}) => {
  const viewport = { width: 1280, height: 1024 };
  await page.setViewportSize(viewport);
  await page.goto('/');
  await page.locator('header a[href="#service"]').click();
  await expect.poll(() => sectionEdge(page.locator('#service'), 'top')).toBe(0);

  const sections = page.locator('#how-it-works > section');
  await expect(sections).toHaveCount(6);
  await page.mouse.move(640, 512);
  const all = await sections.all();
  const lastInvitation = all[all.length - 1];
  for (const section of all.slice(1, -1)) {
    const heading = section.getByRole('heading', { level: 2 });
    // 높이가 다른 각 섹션의 시작점을 지나치지 않고 100px 앞까지 접근한다.
    await page.mouse.wheel(0, (await sectionEdge(section, 'top')) - 100);
    await expect.poll(() => sectionEdge(section, 'top')).toBeCloseTo(0, 0);
    expect(await sectionEdge(heading, 'top')).toBeGreaterThanOrEqual(
      await sectionEdge(page.locator('header'), 'bottom'),
    );
  }

  // 마지막 안내는 화면보다 낮아 상단까지 올라올 수 없으므로 페이지 끝에서 전부 보이면 된다.
  await page.mouse.wheel(0, await sectionEdge(lastInvitation, 'top'));
  await expect
    .poll(() => sectionEdge(lastInvitation, 'bottom'))
    .toBeCloseTo(viewport.height, 0);
  await expect(lastInvitation).toBeInViewport({ ratio: 1 });

  await expect(page.getByRole('link', { name: '맨 위로 이동' })).toHaveCount(0);
  await expect(page.locator('header')).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('header')).toHaveCSS('border-bottom-width', '0px');
  await page.getByRole('link', { name: 'MOING 홈' }).click();
  await expect.poll(() => sectionEdge(page.locator('#top'), 'top')).toBe(0);
});

test('짧게 스크롤하거나 섹션을 지나치면 이전 위치로 끌려가지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('#top')).toBeInViewport();
  await page.mouse.move(640, 400);

  const scrollY = () => page.evaluate(() => window.scrollY);
  for (const delta of [120, 800, 120, -360]) {
    const expected = (await scrollY()) + delta;
    await page.mouse.wheel(0, delta);
    await expect.poll(scrollY).toBe(expected);
    // 처음 도달한 뒤에도 자동 정렬로 되돌아가지 않는지 확인한다.
    await page.waitForTimeout(400);
    expect(await scrollY()).toBe(expected);
  }
});

test('작은 화면에서는 긴 섹션의 마지막 카드까지 스크롤할 수 있다', async ({
  page,
}) => {
  const viewport = { width: 320, height: 480 };
  await page.setViewportSize(viewport);
  await page.goto('/');
  const serviceLink = page.locator('header a[href="#service"]');
  await expect(serviceLink).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await serviceLink.click();
  await expect(page).toHaveURL('/#service');
  const service = page.locator('#service');
  await expect.poll(() => sectionEdge(service, 'top')).toBeCloseTo(0, 0);
  const overflow = (await sectionEdge(service, 'bottom')) - viewport.height;
  expect(overflow).toBeGreaterThan(0);
  const lastCard = service.getByRole('listitem').last();
  await expect(lastCard).not.toBeInViewport();
  await page.mouse.move(160, 240);
  await page.mouse.wheel(0, overflow);
  await expect
    .poll(() => sectionEdge(service, 'bottom'))
    .toBeCloseTo(viewport.height, 0);
  await expect(lastCard).toBeInViewport({ ratio: 1 });

  const next = page.locator('#service + section');
  await page.mouse.wheel(0, 320);
  await expect.poll(() => sectionEdge(next, 'top')).toBeCloseTo(0, 0);
  expect(
    await sectionEdge(next.getByRole('heading', { level: 2 }), 'top'),
  ).toBeGreaterThanOrEqual(await sectionEdge(page.locator('header'), 'bottom'));
});
