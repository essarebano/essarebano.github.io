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
