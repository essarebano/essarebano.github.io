// Capture a press on Hammy before the camera's drag listener gets it. Pick
// on press, not release: a running hamster can outrun even a quick tap.
export function handleHammy(scene, { hits, pet, carry, drop, cancel }) {
  const { canvas } = scene;
  let press, claimed;
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      claimed = hits(e);
      if (!claimed) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      e.stopImmediatePropagation();
    },
    true,
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (press?.id !== e.pointerId) return;
      e.stopImmediatePropagation();
      if (
        !press.moved &&
        Math.hypot(e.clientX - press.x, e.clientY - press.y) <=
          (e.pointerType === 'mouse' ? 5 : 10)
      )
        return;
      press.moved = true;
      canvas.style.cursor = 'grabbing';
      carry(e.clientX, e.clientY);
    },
    true,
  );
  function release(e) {
    if (!press || (e && press.id !== e.pointerId)) return;
    const { moved } = press;
    press = null;
    canvas.style.cursor = 'default';
    if (e?.type !== 'pointerup') cancel();
    else if (moved) drop(e.clientX, e.clientY);
    else pet(e);
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, release, true);
  canvas.addEventListener(
    'click',
    (e) => {
      if (claimed) e.stopImmediatePropagation();
      claimed = false;
    },
    true,
  );
  return () => release();
}
