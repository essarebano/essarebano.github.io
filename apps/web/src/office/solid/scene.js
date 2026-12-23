import * as T from 'three';
import { group, bake, heightScale } from './parts';
import { wall, pegboard, interior } from './interior';
import { desk, accessories, media } from './workstation';
import { seat } from './seat';
import { deskWork, hammyAt } from '../hamster/routine';
import { lighting, particles } from './lighting';
import { dragToLook, every, nearby, watchSize } from '../view';

const centre = new T.Vector3(130, 77 * heightScale, 106);
const monitor = new T.Vector3(19, 103 * heightScale, 112);
const halfPi = Math.PI / 2;

export function createDiorama(parent, state, canvas, gl, onLost) {
  const disposal = new AbortController(),
    { signal } = disposal;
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
    aspect,
    width,
    viewport;
  let yaw = 0,
    tilt = 0,
    targetYaw = 0,
    targetTilt = 0,
    homeYaw = 0,
    homeTilt = 0;
  const outside = interior(root, state);
  const { date, dial } = wall(root, state);
  pegboard(root);
  const { main, side, notebook, input, status, mouse } = desk(root, state);
  const { broadcast, deck, led } = media(root, state);
  const updateProps = accessories(root, state);
  const moveSeat = seat(root, state, restChair);
  function swivel() {
    moveSeat();
    const work = state.work && deskWork(state, performance.now());
    mouse.position.x = work?.mouse ?? 0;
  }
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
      recenter();
      seconds = yaw = tilt = 0;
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
  function resize(w, h) {
    width = w;
    viewport = h;
    aspect = w / h;
    const pad = h > 640 ? 112 : 60;
    const pixels = Math.max((418 * h) / (h - pad), 510 / aspect);
    height = pixels / Math.SQRT2;
    renderer.setSize(Math.round(pixels * aspect), Math.round(pixels), false);
    move(zoom);
    // Resizing clears the canvas. Fill it before the browser paints.
    draw();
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
    const spot = name === 'hamster' && hammyAt(state, performance.now()).spot;
    const v = (
      spot
        ? new T.Vector3(spot.x, (spot.y + 20) * heightScale, spot.z)
        : anchors.get(name).clone()
    ).project(camera);
    return [((v.x + 1) * width) / 2, ((1 - v.y) * viewport) / 2];
  }
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  function cast(x, y) {
    pointer.set((2 * x) / width - 1, 1 - (2 * y) / viewport);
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
  const hit = (x, y, reach = 2) => nearby(x, y, reach, pick);

  const look = dragToLook(canvas, signal, {
    locked: () => state.reduceMotion || zoom > 0,
    grab: () => [homeYaw, homeTilt],
    turn([fromYaw, fromTilt], dx, dy) {
      homeYaw = T.MathUtils.clamp(fromYaw - dx * 2.2, -0.6, 0.6);
      homeTilt = T.MathUtils.clamp(fromTilt + dy * 0.9, -0.2, 0.24);
      aim(0, 0);
    },
    hover: (x, y) => aim(x * 0.105, y * 0.04),
  });
  function aim(x, y) {
    targetYaw = homeYaw + x;
    targetTilt = homeTilt + y;
  }
  function recenter() {
    homeYaw = homeTilt = 0;
    aim(0, 0);
  }
  // Safari can drop the graphics context of a page in the background.
  let lossTimer;
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      clearTimeout(lossTimer);
      lossTimer = setTimeout(onLost, 2000);
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      clearTimeout(lossTimer);
      refresh();
      relight();
    },
    { signal },
  );
  let previous = 0,
    request;
  const outsideDue = every(1000 / 6),
    programsDue = every(1000 / 12),
    wakingDue = every(1000 / 30);
  function frame(t) {
    request = requestAnimationFrame(frame);
    if (parent.hidden || document.hidden) return;
    const blend = 1 - Math.exp(-(t - previous) / (look.dragging() ? 24 : 78));
    previous = t;
    if (!state.reduceMotion) {
      const difference =
        Math.abs(targetYaw - yaw) + Math.abs(targetTilt - tilt);
      if (difference > 0.0005) {
        yaw += (targetYaw - yaw) * blend;
        tilt += (targetTilt - tilt) * blend;
        move(zoom);
      }
      // Follow every frame of a push, then ease off as the hamster settles.
      const waking = wakingDue(t);
      const dozing = hammyAt(state, performance.now()).mood === 'asleep';
      if (state.motion) restChair();
      else if (waking && !dozing) {
        swivel();
        dirty = true;
      }
      seconds = t / 1000;
      // Each render draws the whole room, so repaint its screens together.
      if (outsideDue(t)) {
        outside.paint(seconds, yaw * 2);
        dirty = true;
      }
      if (programsDue(t)) {
        if (!state.sleeping) {
          main.paint(seconds);
          if (state.portraitOn) side.paint(seconds);
        }
        if (state.channel !== 'off') broadcast.paint(seconds);
        dust(seconds);
        // Breathing is too slight to redraw every shadow in the room.
        if (dozing) swivel();
        else if (!state.motion) relight();
        dirty = true;
      }
    }
    if (dirty) draw();
  }
  function draw() {
    renderer.render(scene, camera);
    dirty = false;
  }
  watchSize(parent, signal, resize);
  refresh();
  frame(0);
  function dispose() {
    cancelAnimationFrame(request);
    clearTimeout(lossTimer);
    disposal.abort();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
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
    recenter,
    dispose,
    solid: true,
  };
}
