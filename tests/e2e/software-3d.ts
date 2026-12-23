import type { Page } from '@playwright/test';

/**
 * Lets the 3D wallpaper run on the software renderer that test browsers use.
 * Visitors without a graphics card get the 2D picture instead.
 */
export const allowSoftware3D = (page: Page) =>
  page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      options?: object,
    ) {
      return original.call(this, kind, {
        ...options,
        failIfMajorPerformanceCaveat: false,
      });
    } as typeof original;
    const read = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name) {
      // UNMASKED_RENDERER_WEBGL
      return name === 0x9246 ? 'Test graphics' : read.call(this, name);
    };
  });
