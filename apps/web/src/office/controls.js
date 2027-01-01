import { $, control } from './page';
/** @import { Office } from './state' */

/**
 * A button over each object, so that a keyboard and a screen reader reach
 * everything a pointer can, and the outline around the current object.
 * @param {Office} office
 * @param {Record<string, any[]>} targets where each focus ring sits in 2D
 */
export function createControls(office, targets) {
  const { state, messages, detail } = office;
  const buttons = [];
  // Outline what the pointer is on, else what the keyboard or a note is on.
  let hovered, focused, marked, tapTimer;
  function mark() {
    const key = hovered ?? focused ?? detail.subject();
    if (key === marked) return;
    marked = key;
    office.scene.highlight(key);
  }
  function hover(key) {
    clearTimeout(tapTimer);
    hovered = key;
    mark();
  }
  // Keep the keyboard focus ring outside his ears and full cheek pouches.
  function frameHammy(btn) {
    const { top, bottom } = office.scene.bounds('hamster');
    const size = Math.max(30, Math.ceil(bottom - top));
    btn.style.width = btn.style.height = size + 'px';
  }
  function placeHammy() {
    const btn = control('hamster');
    const [x, y] = office.scene.project('hamster');
    btn.style.left = x + 'px';
    btn.style.top = y + 'px';
    if (messages.labels('hamster') || messages.answers('hamster'))
      messages.place();
  }
  function place() {
    document.body.dataset.facing = String(office.scene.facing());
    messages.place();
    detail.place();
    office.markers?.place();
    if (focused === 'hamster') frameHammy(control('hamster'));
    for (const [button, x, y] of buttons) {
      const [u, v] = office.scene.project(button.dataset.object, x, y);
      button.style.left = u + 'px';
      button.style.top = v + 'px';
    }
  }
  // A held Enter would turn the console on and go straight on into the race.
  $('#hotspots').addEventListener('keydown', (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  });
  for (const [key, [x, y]] of Object.entries(targets)) {
    const btn = document.createElement('button');
    btn.dataset.object = key;
    btn.setAttribute('aria-label', office.label(key));
    btn.onclick = (event) => office.activate(key, event);
    if (key === 'hamster') {
      btn.setAttribute(
        'aria-description',
        'Enter to pet. Up or Down sends Hammy to another object in view.',
      );
      btn.onkeydown = (e) => {
        if (
          !['ArrowUp', 'ArrowDown'].includes(e.key) ||
          state.motion ||
          state.held
        )
          return;
        e.preventDefault();
        const choices = office.hammy.availableStops();
        if (!choices.length) return;
        const at = choices.indexOf(
          state.work ? 'keyboard' : (state.visit?.key ?? ''),
        );
        const step = e.key === 'ArrowUp' ? 1 : -1;
        messages.clear();
        const index =
          at === -1 && step === -1
            ? choices.length - 1
            : (at + step + choices.length) % choices.length;
        office.hammy.sendHammy(choices[index]);
        office.scene.reveal('hamster');
      };
    }
    if (key === 'bag') btn.setAttribute('aria-expanded', 'false');
    btn.onfocus = () => {
      focused = key;
      mark();
      // Bring an object on the far side round, or slide to it on a phone.
      if (office.phase === 'room') office.scene.reveal(key);
      if (key === 'hamster') frameHammy(btn);
      messages.label(key, office.label(key));
    };
    btn.onblur = () => {
      focused = undefined;
      mark();
      messages.hideLabel();
    };
    $('#hotspots').append(btn);
    buttons.push([btn, x, y]);
  }
  return {
    mark,
    hover,
    hovers: (key) => hovered === key,
    /** A finger cannot hover, so confirm for a moment what it selected. */
    confirm(key) {
      hover(key);
      tapTimer = setTimeout(hover, 900);
    },
    place,
    placeHammy,
    /** Outline the same object in a scene that has just opened. */
    showMark: () => office.scene.highlight(marked),
  };
}
