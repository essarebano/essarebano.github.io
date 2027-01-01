/** @import { OfficeState } from './state' */

// Everything about the race loads when the first one opens: its page, controls
// and pictures, also those for the TV. Until then nobody pays for them.
/** @param {OfficeState} state */
export function createGame(element, state, { repaint, say, loaded }) {
  /** @type {ReturnType<typeof import('./arcade').createArcade> | undefined} */
  let arcade;
  // Leaving while they load means the race is no longer wanted.
  let request = 0;
  async function open(from) {
    const mine = ++request;
    const slow = setTimeout(() => {
      if (mine === request) say('Loading the race…');
    }, 400);
    try {
      const { createArcade, raceFeed } = await import('./arcade');
      if (!arcade) {
        arcade = createArcade(element, state, repaint);
        state.raceFeed = raceFeed;
        loaded();
      }
    } catch (error) {
      console.error('The race could not load', error);
      if (mine === request) say('Race unavailable');
      return;
    } finally {
      clearTimeout(slow);
    }
    if (mine === request) arcade.open(from);
  }
  /** Returns whether the game was open, so Escape does one thing at a time. */
  function close(restore = false) {
    request++;
    return arcade?.close(restore) ?? false;
  }
  /** Something else opens over the race, or instead of it. */
  function pause() {
    request++;
    arcade?.pause();
  }
  return { open, close, pause };
}
