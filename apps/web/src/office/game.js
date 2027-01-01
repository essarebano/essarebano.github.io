/** @import { OfficeState } from './state' */

// The controls load when the first race opens. Until then nobody pays for
// them, and the TV can already show its demo.
/** @param {OfficeState} state */
export function createGame(element, state, repaint, unavailable) {
  /** @type {ReturnType<typeof import('./arcade').createArcade> | undefined} */
  let arcade;
  // Leaving while they load means the race is no longer wanted.
  let request = 0;
  async function open(from) {
    const mine = ++request;
    try {
      const { createArcade } = await import('./arcade');
      arcade ??= createArcade(element, state, repaint);
    } catch (error) {
      console.error('The race could not load', error);
      if (mine === request) unavailable();
      return;
    }
    if (mine === request) arcade.open(from);
  }
  /** Returns whether the game was open, so Escape does one thing at a time. */
  function close(restore = false) {
    request++;
    return arcade?.close(restore) ?? false;
  }
  function pause() {
    request++;
    arcade?.pause();
  }
  return { open, close, pause };
}
