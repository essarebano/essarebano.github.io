import { handleHammy } from './hamster/drag';
import { landing, stations } from './hamster/rounds';
import { hammyAt } from './hamster/routine';
import { about, names } from './objects';
import { $ } from './page';
import { sunlight } from './sunlight';
/** @import { Office } from './state' */

/** What a mouse or a finger does to the picture of the room.
 * @param {Office} office
 * @param {boolean} touch whether the main pointer is a finger */
export function createPointer(office, touch) {
  const { state, messages, guide, controls } = office;
  // Fingers cover more than the pixel under them.
  let reach = touch ? 14 : 2;
  let floorTap = -Infinity;
  let dragStart, cancelGrab;
  function objectAt(x, y) {
    if (office.chair.pushedAt(x, y)) return 'chair';
    const key = office.scene.hit(x, y, reach);
    if (
      key === 'hamster' &&
      state.motion &&
      !hammyAt(state, performance.now()).spot
    )
      return 'chair';
    return key;
  }
  // Runs before the room's own listener, which keeps a drag to itself.
  for (const type of ['pointerdown', 'pointermove'])
    $('#scene').addEventListener(
      type,
      ({ buttons, clientX: x, clientY: y }) => {
        if (type === 'pointerdown') dragStart = [x, y];
        else if (
          buttons &&
          dragStart &&
          !state.reduceMotion &&
          Math.hypot(x - dragStart[0], y - dragStart[1]) > 40
        )
          guide.did('look');
      },
      true,
    );
  /** Listen to the scene that is showing now. */
  function connect() {
    const { canvas } = office.scene;
    let finger = touch;
    const targetAt = (x, y) => {
      const key = office.scene.dropTarget(x, y);
      return stations.includes(key)
        ? key
        : landing(office.scene.roomPoint(x, y), state.time);
    };
    cancelGrab = handleHammy(office.scene, {
      hits(e) {
        finger = e.pointerType !== 'mouse';
        reach = finger ? 14 : 2;
        if (office.phase !== 'room' || state.motion) return false;
        // Avoid a second full raycast for presses elsewhere in the room.
        const { left, top, right, bottom } = office.scene.bounds('hamster');
        const pad = reach + 12;
        if (
          e.clientX < left - pad ||
          e.clientX > right + pad ||
          e.clientY < top - pad ||
          e.clientY > bottom + pad ||
          objectAt(e.clientX, e.clientY) !== 'hamster'
        )
          return false;
        dragStart = null;
        messages.hideLabel();
        return true;
      },
      pet(e) {
        office.activate('hamster', e);
      },
      carry(x, y) {
        if (!state.held) {
          guide.did('touch');
          office.closePanels();
          office.computer.forgetTap();
          office.chair.settle();
          floorTap = -Infinity;
        }
        office.hammy.carry({
          ...office.scene.roomPoint(x, y, true),
          yaw: office.scene.facingYaw(),
        });
        const target = targetAt(x, y);
        const key = typeof target === 'string' ? target : undefined;
        if (!controls.hovers(key)) controls.hover(key);
        if (key && messages.labels(key)) messages.place();
        else if (key)
          messages.label(
            key,
            key === 'window' && sunlight(state.time)
              ? 'Sunbathe by the window'
              : 'Drop on ' + names[key],
          );
        else messages.hideLabel();
        office.scene.restChair();
        controls.placeHammy();
      },
      drop(x, y) {
        const target = targetAt(x, y);
        messages.hideLabel();
        controls.hover();
        office.hammy.sendHammy(target);
      },
      cancel() {
        state.held = undefined;
        messages.hideLabel();
        controls.hover();
        office.hammy.followMood();
        office.scene.restChair();
      },
    });
    canvas.onpointerdown = () => {
      messages.hideLabel();
    };
    canvas.onpointermove = (e) => {
      // A held button may be turning the room, which leaves the label behind.
      if (e.pointerType === 'touch' || e.buttons) return;
      const key = objectAt(e.clientX, e.clientY);
      canvas.style.cursor =
        key === 'hamster' ? 'grab' : key ? 'pointer' : 'default';
      if (!controls.hovers(key)) controls.hover(key);
      if (!key || messages.answers(key)) return messages.hideLabel();
      if (messages.labels(key)) return;
      const words =
        key === 'computer' && !state.sleeping
          ? about(key, office.twice + ' to start')
          : office.label(key);
      messages.label(key, words);
    };
    canvas.onpointerleave = (e) => {
      if (e.pointerType === 'touch') return;
      controls.hover();
      messages.hideLabel();
    };
    canvas.onclick = (e) => {
      messages.hideLabel();
      const key = objectAt(e.clientX, e.clientY);
      if (finger) controls.confirm(key);
      // Measure the taps themselves, even if drawing the room delayed a click.
      const now = e.timeStamp;
      if (!key && now - floorTap <= 480) office.recenter();
      floorTap = key ? -Infinity : now;
      office.activate(key, e);
    };
    office.scene.onOrbit(controls.place);
    controls.showMark();
    controls.place();
  }
  /** Put Hammy back when something else takes over from the drag. */
  const cancel = () => cancelGrab?.();
  window.addEventListener('blur', cancel);
  return { connect, cancel };
}
