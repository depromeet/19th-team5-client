/// <reference lib="dom" />
import type { Page } from '@playwright/test';

/**
 * 페이지가 열리기 전에 WebGL2를 쓸 수 없게 만든다. 3D 씬은 그 대신 장면마다 문구가 다른 대체 화면을
 * 보여주므로, 테스트하는 기기에 GPU가 있든 없든 어떤 3D 장면을 골랐는지 같은 방법으로 확인할 수 있다.
 */
export async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      writable: true,
      value(this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
        return args[0] === 'webgl2' ? null : getContext.apply(this, args);
      },
    });
  });
}
