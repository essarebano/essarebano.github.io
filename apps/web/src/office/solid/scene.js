import * as T from 'three';
import { group, bake } from './parts';
import { wall, pegboard, interior } from './interior';
import { desk, accessories, media } from './workstation';
import { seat } from './seat';
import { lighting, particles } from './lighting';

// At 45 degrees azimuth and 30 degrees elevation this scale projects the
// room onto the same 2:1 pixel grid used by the Canvas fallback.
const heightScale = Math.sqrt(2 / 3);
const centre = new T.Vector3(130, 77 * heightScale, 106);
const monitor = new T.Vector3(19, 103 * heightScale, 112);
const halfPi = Math.PI / 2;

export function createDiorama(parent, state, canvas, gl) {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.BasicShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1800);
  const root = group(scene);
  root.scale.y = heightScale;
  let dirty = true,
    seconds = 0,
    zoom = 0,
    height,
    aspect;
  let yaw = 0,
    tilt = 0,
    targetYaw = 0,
    targetTilt = 0;
  const outside = interior(root, state);
  const { date, dial } = wall(root, state);
  pegboard(root);
  const { main, side, notebook, input, status } = desk(root, state);
  const { broadcast, deck, led } = media(root, state);
  const updateProps = accessories(root, state);
  const swivel = seat(root, state, relight);
  bake(root);
  const updateLights = lighting(scene, root, state);
  const dust = particles(root, state);

  function relight() {
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }
  function restChair() {
    swivel();
    relight();
  }
  function refreshClock(dateChanged) {
    if (dateChanged) date.paint();
    dial.paint();
    dirty = true;
  }
  function refresh(...objects) {
    if (state.reduceMotion) {
      reset();
      seconds = yaw = tilt = targetYaw = targetTilt = 0;
      move(zoom);
    }
    const all = !objects.length;
    if (all) {
      outside.paint(seconds, yaw * 2);
      refreshClock(true);
      restChair();
    }
    if (all || objects.includes('computer')) {
      for (const display of [main, side, notebook, input, status])
        display.paint(seconds);
    }
    if (all || objects.includes('tv')) {
      for (const display of [broadcast, deck, led]) display.paint(seconds);
    }
    updateLights();
    updateProps();
    dust(seconds);
    if (objects.includes('bag') || objects.includes('coffee')) relight();
    dirty = true;
  }
  let onViewChange;
  function move(amount) {
    zoom = amount;
    const orbit = 1 - amount;
    // Stay above the chair until the monitor fills the frame.
    const turn = amount ** 3;
    const azimuth = Math.PI / 4 + orbit * yaw + (turn * Math.PI) / 4;
    const elevation = (1 - turn) * (Math.PI / 6 + tilt);
    const target = centre.clone().lerp(monitor, amount);
    camera.position
      .setFromSphericalCoords(680, halfPi - elevation, azimuth)
      .add(target);
    camera.lookAt(target);
    const size =
      height * orbit + Math.min(40 * heightScale, 72 / aspect) * amount;
    camera.top = size / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (!zoom) onViewChange?.();
    dirty = true;
  }
  function resize() {
    aspect = innerWidth / innerHeight;
    const pad = innerHeight > 640 ? 112 : 60;
    const pixels = Math.max(
      (418 * innerHeight) / (innerHeight - pad),
      510 / aspect,
    );
    height = pixels / Math.SQRT2;
    renderer.setSize(Math.round(pixels * aspect), Math.round(pixels), false);
    move(zoom);
  }
  // Keep accessible focus targets and close-ups attached to their objects.
  root.updateMatrixWorld(true);
  const anchors = new Map();
  for (const object of root.children) {
    if (object.name)
      anchors.set(
        object.name,
        new T.Box3().setFromObject(object).getCenter(new T.Vector3()),
      );
  }
  anchors.set('tvNotice', new T.Vector3(235, 60 * heightScale, 19));
  function project(name) {
    const v = anchors.get(name).clone().project(camera);
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
  }
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  function cast(x, y) {
    pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    ray.setFromCamera(pointer, camera);
  }
  // Intersect the front of the corkboard, in the same units as its pins.
  const boardFace = new T.Plane(new T.Vector3(0, 0, 1), -8);
  function boardPoint(x, y) {
    cast(x, y);
    const point = ray.ray.intersectPlane(boardFace, new T.Vector3());
    return [point.x - 42, 109 - point.y / heightScale];
  }
  function pick(x, y) {
    cast(x, y);
    // The nearest visible solid takes the click, including furniture
    // blocking an interactive object behind it.
    for (const { object } of ray.intersectObject(root)) {
      if (!object.isMesh || object.material.transparent) continue;
      let name,
        visible = true;
      for (let o = object; o !== root; o = o.parent) {
        visible = visible && o.visible;
        if (o.name) name = o.name;
      }
      if (visible) return name;
    }
  }
  function hit(x, y) {
    const key = pick(x, y);
    if (key) return key;
    const r = innerWidth < 680 ? 5 : 2;
    return pick(x - r, y) || pick(x + r, y) || pick(x, y + r) || pick(x, y - r);
  }

  // Drag empty space to look around. Leave taps on room objects alone.
  let drag,
    swiped = false;
  canvas.style.touchAction = 'pinch-zoom';
  canvas.addEventListener('pointerdown', (e) => {
    swiped = false;
    if (
      state.reduceMotion ||
      zoom ||
      e.button !== 0 ||
      !e.isPrimary ||
      hit(e.clientX, e.clientY)
    )
      return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, tilt };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state.reduceMotion || zoom) return;
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 5) swiped = true;
      if (!swiped) return;
      targetYaw = T.MathUtils.clamp(
        drag.yaw - (dx / innerWidth) * 1.7,
        -0.44,
        0.44,
      );
      targetTilt = T.MathUtils.clamp(
        drag.tilt + (dy / innerHeight) * 0.7,
        -0.16,
        0.14,
      );
      canvas.style.cursor = 'grabbing';
      e.stopImmediatePropagation();
    } else if (e.pointerType === 'mouse') {
      targetYaw = (e.clientX / innerWidth - 0.5) * 0.105;
      targetTilt = (0.5 - e.clientY / innerHeight) * 0.04;
    }
  });
  function reset() {
    drag = null;
    targetYaw = targetTilt = 0;
    canvas.style.cursor = 'default';
  }
  canvas.addEventListener('lostpointercapture', reset);
  canvas.addEventListener('pointerleave', () => {
    if (!drag) reset();
  });
  canvas.addEventListener('click', (e) => {
    if (swiped) {
      e.stopImmediatePropagation();
      swiped = false;
    }
  });
  let last = 0,
    lastChair = 0,
    lastView = 0,
    previous = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (parent.hidden || document.hidden) return;
    const blend = 1 - Math.exp(-(t - previous) / 78);
    previous = t;
    if (!state.reduceMotion) {
      const difference =
        Math.abs(targetYaw - yaw) + Math.abs(targetTilt - tilt);
      if (difference > 0.0005) {
        yaw += (targetYaw - yaw) * blend;
        tilt += (targetTilt - tilt) * blend;
        move(zoom);
      }
      if (state.motion && t - lastChair >= 1000 / 36) {
        restChair();
        lastChair = t;
      }
      if (t - last >= 1000 / 12) {
        seconds = t / 1000;
        if (t - lastView >= 1000 / 6) {
          outside.paint(seconds, yaw * 2);
          lastView = t;
        }
        if (!state.sleeping) {
          main.paint(seconds);
          if (state.portraitOn) side.paint(seconds);
        }
        if (state.channel !== 'off') broadcast.paint(seconds);
        dust(seconds);
        dirty = true;
        last = t;
      }
    }
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
  }
  resize();
  refresh();
  frame(0);
  window.addEventListener('resize', resize);
  return {
    canvas,
    move,
    project,
    boardPoint,
    onOrbit(callback) {
      onViewChange = callback;
    },
    hit,
    refresh,
    refreshClock,
    restChair,
    orbit: true,
  };
}
