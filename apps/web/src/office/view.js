// Show the whole room with a little air on each side. A phone held upright fills
// over half its height and runs off both sides instead. A scene can settle for a
// height nearby that suits its pixels.
export function frameRoom(width, height, room, settle = (tall) => tall) {
  const pad = height > 640 ? 112 : 60;
  const tall = settle(
    Math.max(
      (room.h * height) / (height - pad),
      Math.min((room.w * height) / width, room.h / 0.545),
    ),
  );
  const wide = (tall * width) / height;
  // A sliver off the empty corners is not worth sliding for.
  const spare = (room.w - wide) / 2;
  return { tall, wide, spare: spare < 24 ? 0 : spare };
}

const within = (v, limit) => Math.max(-limit, Math.min(v, limit));

// Slide a cropped room sideways. Whatever is left of the drag turns it.
export function slideRoom(from, dx, { wide, spare }) {
  const wanted = from - dx * wide;
  const shift = within(wanted, spare);
  return [shift, (shift - wanted) / wide];
}

// How far to slide until an object near the edge of the screen shows whole.
export function slideToward({ left, right }, width, shift, { wide, spare }) {
  const margin = 24;
  const over =
    right - left > width - 2 * margin
      ? (left + right - width) / 2
      : Math.min(0, left - margin) + Math.max(0, right - width + margin);
  return within(shift + (over * wide) / width, spare);
}

// Whether the middle of an object is still on screen after sliding on by `more`.
export function staysInView({ left, right }, width, more, { wide }) {
  const middle = (left + right) / 2 - (more * width) / wide;
  return middle > 0 && middle < width;
}

// A button moves the room the way it turns: first to the edge of a cropped view,
// then round, where the same corner of the room is at the other edge.
export function slideToEdge(shift, direction, { spare }) {
  const edge = -direction * spare;
  return !spare || Math.abs(shift - edge) < 1
    ? { turns: true, shift: -edge }
    : { turns: false, shift: edge };
}

// Look around by dragging from anywhere, including on top of an object.
// Short presses stay taps. A finger wobbles more than a mouse.
export function dragToLook(canvas, signal, { locked, grab, turn, hover }) {
  let drag,
    swiped = false,
    resting;
  const on = (type, listener) =>
    canvas.addEventListener(type, listener, { signal });
  on('pointerdown', (e) => {
    swiped = false;
    if (locked() || e.button !== 0 || !e.isPrimary) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: grab() };
  });
  on('pointermove', (e) => {
    if (locked()) return;
    if (drag?.id === e.pointerId) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!swiped) {
        if (Math.hypot(dx, dy) <= (e.pointerType === 'mouse' ? 5 : 10)) return;
        swiped = true;
        canvas.setPointerCapture(e.pointerId);
      }
      turn(drag.from, dx / canvas.clientWidth, dy / canvas.clientHeight);
      canvas.style.cursor = 'grabbing';
      e.stopImmediatePropagation();
    } else if (e.pointerType === 'mouse') {
      hover(
        e.clientX / canvas.clientWidth - 0.5,
        0.5 - e.clientY / canvas.clientHeight,
      );
      // Settle back onto the pixel grid once the mouse stops.
      clearTimeout(resting);
      resting = setTimeout(() => {
        if (!drag && !signal.aborted) hover(0, 0);
      }, 1200);
    }
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    canvas.style.cursor = 'default';
  }
  on('pointerup', release);
  on('pointercancel', release);
  on('lostpointercapture', release);
  on('pointerleave', () => {
    if (!drag) hover(0, 0);
  });
  on('click', (e) => {
    if (swiped) e.stopImmediatePropagation();
    swiped = false;
  });
  return { dragging: () => swiped && Boolean(drag) };
}

// Measure the scene instead of the window. Pinch zoom changes innerWidth on iPad.
export function watchSize(parent, signal, resize) {
  let width, height, density;
  function measure() {
    // A hidden scene has no size. It is measured again when it returns.
    const w = parent.clientWidth || (width ? 0 : innerWidth);
    const h = parent.clientHeight || (height ? 0 : innerHeight);
    if (
      !w ||
      !h ||
      (w === width && h === height && density === devicePixelRatio)
    )
      return;
    density = devicePixelRatio;
    width = w;
    height = h;
    resize(w, h);
  }
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(parent);
  // Moving to a screen of another density keeps the size but changes the pixels.
  addEventListener('resize', measure, { signal });
  signal.addEventListener('abort', () => observer.disconnect());
}

// Fire once per interval on a fixed phase. Different phases spread the repaints
// over several frames, while a late frame still catches up on all of them.
export function every(interval, phase = 0) {
  let slot;
  return (time) => {
    const next = Math.floor((time - phase) / interval);
    if (next === slot) return false;
    slot = next;
    return true;
  };
}

/**
 * Calls once when most frames of a trial come late. Loading does not count, and
 * neither does a single long pause.
 */
export function createPace(slow, { trial = 60, skip = 20, late = 70 } = {}) {
  let last,
    frames = -skip,
    delayed = 0,
    done = false;
  return {
    pause() {
      last = undefined;
    },
    tick(time) {
      if (done) return;
      const wait = time - last;
      last = time;
      if (!(wait > 0)) return;
      if (++frames <= 0) return;
      if (wait > late) delayed++;
      if (frames < trial) return;
      done = delayed > trial / 2;
      if (done) slow();
      frames = delayed = 0;
    },
  };
}

// Search outward from the tap, nearest ring first.
export function nearby(x, y, reach, test) {
  const exact = test(x, y);
  if (exact) return exact;
  for (const r of reach > 6 ? [reach / 2, reach] : [reach])
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const key = test(x + Math.cos(a) * r, y + Math.sin(a) * r);
      if (key) return key;
    }
}
