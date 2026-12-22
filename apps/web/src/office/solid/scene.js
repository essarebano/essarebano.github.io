import * as T from 'three';
import { group, bake, heightScale } from './parts';
import { wall, pegboard, interior } from './interior';
import { desk, accessories, media } from './workstation';
import { seat } from './seat';
import { plushAt } from '../dedenne/mood';
import { lighting, particles } from './lighting';
import { outlines } from './outline';
import {
  dragToLook,
  every,
  frameRoom,
  nearby,
  slideRoom,
  slideToward,
  watchSize,
} from '../view';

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
  // Room units, for a phone that shows only part of the room at a time.
  let shift = 0,
    homeShift = 0,
    frameSize;
  const outside = interior(root, state);
  const { date, dial } = wall(root, state);
  pegboard(root);
  const { main, side, notebook, input, status } = desk(root, state);
  const { broadcast, deck, led } = media(root, state);
  const updateProps = accessories(root, state);
  const swivel = seat(root, state, restChair);
  bake(root);
  const updateLights = lighting(scene, root, state);
  const dust = particles(root, state);
  const outline = outlines(root);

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
      seconds = 0;
      aim(0, 0);
      settle(1);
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
    const slide = (shift / Math.SQRT2) * orbit;
    camera.left += slide;
    camera.right += slide;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (!zoom) onViewChange?.();
    dirty = true;
  }
  function resize(w, h) {
    width = w;
    viewport = h;
    aspect = w / h;
    frameSize = frameRoom(w, h);
    const { tall, wide, spare } = frameSize;
    shift = homeShift = T.MathUtils.clamp(homeShift, -spare, spare);
    height = tall / Math.SQRT2;
    renderer.setSize(Math.round(wide), Math.round(tall), false);
    outline.resize(canvas.width, canvas.height);
    move(zoom);
    // Resizing clears the canvas. Fill it before the browser paints.
    draw();
  }
  // Keep accessible focus targets and close-ups attached to their objects.
  root.updateMatrixWorld(true);
  const boxes = new Map();
  for (const object of root.children) {
    if (object.name) boxes.set(object.name, new T.Box3().setFromObject(object));
  }
  const corner = new T.Vector3();
  function onScreen() {
    corner.project(camera);
    return [((corner.x + 1) * width) / 2, ((1 - corner.y) * viewport) / 2];
  }
  function project(name) {
    boxes.get(name).getCenter(corner);
    return onScreen();
  }
  function bounds(name) {
    const { min, max } = boxes.get(name);
    const box = {
      left: Infinity,
      top: Infinity,
      right: -Infinity,
      bottom: -Infinity,
    };
    for (let i = 0; i < 8; i++) {
      corner.set(
        i & 1 ? max.x : min.x,
        i & 2 ? max.y : min.y,
        i & 4 ? max.z : min.z,
      );
      const [x, y] = onScreen();
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
    }
    return box;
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
    // A cropped room still slides under a finger with reduced motion.
    locked: () => zoom > 0 || (state.reduceMotion && !frameSize.spare),
    grab: () => [homeYaw, homeTilt, homeShift],
    turn([fromYaw, fromTilt, fromShift], dx, dy) {
      const [slid, rest] = slideRoom(fromShift, dx, frameSize);
      homeShift = slid;
      if (state.reduceMotion) return;
      homeYaw = T.MathUtils.clamp(fromYaw - rest * 2.2, -0.6, 0.6);
      homeTilt = T.MathUtils.clamp(fromTilt + dy * 0.9, -0.2, 0.24);
      aim(0, 0);
    },
    hover(x, y) {
      if (!state.reduceMotion) aim(x * 0.105, y * 0.04);
    },
  });
  function aim(x, y) {
    targetYaw = homeYaw + x;
    targetTilt = homeTilt + y;
  }
  function recenter() {
    homeYaw = homeTilt = homeShift = 0;
    aim(0, 0);
  }
  // Face the desk on the left or the TV on the right, one step at a time.
  function turn(direction) {
    const { spare } = frameSize;
    homeYaw = T.MathUtils.clamp(homeYaw - direction * 0.3, -0.6, 0.6);
    homeShift = T.MathUtils.clamp(
      homeShift + (direction * spare) / 2,
      -spare,
      spare,
    );
    aim(0, 0);
  }
  function reveal(name) {
    homeShift = slideToward(bounds(name), width, shift, frameSize);
  }
  function settle(step) {
    yaw += (targetYaw - yaw) * step;
    tilt += (targetTilt - tilt) * step;
    shift += (homeShift - shift) * step;
    move(zoom);
  }
  function highlight(name) {
    outline.show(name);
    dirty = true;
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
    const difference =
      Math.abs(targetYaw - yaw) +
      Math.abs(targetTilt - tilt) +
      Math.abs(homeShift - shift) / 200;
    if (difference > 0.0005) settle(state.reduceMotion ? 1 : blend);
    if (!state.reduceMotion) {
      // Follow every frame of a push, then ease off as Dedenne settles.
      const waking = wakingDue(t);
      const dozing = plushAt(state, performance.now()).mood === 'asleep';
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
    bounds,
    boardPoint,
    onOrbit(callback) {
      onViewChange = callback;
    },
    hit,
    refresh,
    refreshClock,
    restChair,
    recenter,
    turn,
    reveal,
    highlight,
    dispose,
    solid: true,
  };
}
