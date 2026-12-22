import sheetURL from './dedenne/sheet.png';
import * as T from 'three';
import { createDiorama } from './solid/scene';
import { W, H, start, glow, tint, rect, oval, glyph } from './pixel';
import { shell, windowView, carpet, sunbeams } from './room';
import { calendarSheet } from './calendar';
import { board, shelf, clockFace, pegboard, corkCenter } from './decor';
import { mediaUnit, ps4, steamDeck, tv, gamepad, channelColor } from './gaming';
import {
  desk,
  mount,
  keyboard,
  macMini,
  kvm,
  laptop,
  lamp,
  lampDust,
  coffee,
  headphones,
  mug,
  cans,
  laptopBag,
} from './desk';
import { monitor, mainScreen, sideScreen } from './screens';
import { chair, chairPose, seat } from './chair';
import { plushAt, plushPose, spriteCell } from './dedenne/mood';
import { effects, marks } from './effects';
import {
  dragToLook,
  every,
  frameRoom,
  nearby,
  slideRoom,
  slideToward,
  watchSize,
} from './view';
import { traceSprite } from './trace';

// The 3D room needs WebGL 2. The 2D room draws the same objects on a plain canvas.
export function createRoom(parent, state, view = '3d', onLost = () => {}) {
  const canvas = document.createElement('canvas');
  const gl =
    view === '3d' &&
    canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      stencil: true,
    });
  parent.append(canvas);
  if (gl) return createDiorama(parent, state, canvas, gl, onLost);
  const disposal = new AbortController(),
    { signal } = disposal;
  const fallback = canvas.getContext('2d');
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-250, 250, 213, -213, 1, 1500);
  const ray = new T.Raycaster();
  const layers = [];
  let seconds = 0;
  // Pixel sprites sit on parallel planes. Z separates the walls, props and foreground.
  function layer(name, z, draw, whole = z >= 60) {
    const source = document.createElement('canvas');
    source.width = W;
    source.height = H;
    const ctx = source.getContext('2d', { willReadFrequently: true });
    const map = new T.CanvasTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    map.generateMipmaps = false;
    map.magFilter = map.minFilter = T.NearestFilter;
    const plane = new T.Mesh(
      new T.PlaneGeometry(W, H),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    plane.position.z = z;
    scene.add(plane);
    const item = { name, plane, ctx, paint, left: 0, top: 0, art: null };
    let cropped = false;
    function paint() {
      ctx.clearRect(0, 0, W, H);
      start(ctx, 58 + z * 21);
      draw(ctx, state.reduceMotion ? 0 : seconds);
      const shade = {
        morning: '#ffc76616',
        day: '#38496a2c',
        sunset: '#e94e4711',
        night: '#25164a47',
      }[state.time];
      if (z < 60 && ![4, 14, 22, 22.5, 24, 25].includes(z)) tint(shade);
      if (!state.lights && z < 60 && ![4, 14, 24, 25].includes(z))
        tint(state.time === 'night' ? '#23195391' : '#45265344');
      // Crop the plane to opaque artwork once, avoiding full-screen overdraw per prop.
      if (!cropped && !whole) {
        const rgba = ctx.getImageData(0, 0, W, H).data;
        let l = W,
          r = 0,
          t = H,
          b = 0;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            if (!rgba[4 * (y * W + x) + 3]) continue;
            l = Math.min(l, x);
            r = Math.max(r, x);
            t = Math.min(t, y);
            b = Math.max(b, y);
          }
        // A morning-only object has no bounds until its first visible frame.
        if (r < l) {
          plane.visible = false;
          return;
        }
        item.art = { left: l, top: t, right: r + 1, bottom: b + 1 };
        // The chair's shadow is narrower if it is first drawn in the air.
        const pad = name === 'chair' ? 20 : 10;
        l = Math.max(l - pad, 0);
        r = Math.min(r + pad, W - 1);
        t = Math.max(t - (name === 'chair' ? 145 : pad), 0);
        b = Math.min(b + pad, H - 1);
        const w = r - l + 1,
          h = b - t + 1;
        plane.scale.set(w / W, h / H, 1);
        plane.position.set((r + l + 1 - W) / 2, (H - t - b - 1) / 2, z);
        // Upload only the sprite pixels on subsequent frames. Keep the drawing
        // functions in room coordinates, including the raised chair's full arc.
        const sprite = ctx.getImageData(l, t, w, h);
        source.width = w;
        source.height = h;
        ctx.putImageData(sprite, 0, 0);
        ctx.translate(-l, -t);
        item.left = l;
        item.top = t;
        plane.visible = true;
        cropped = true;
      }
      map.needsUpdate = true;
    }
    layers.push(item);
    return item;
  }
  layer(null, 0, () => shell(state.time));
  const windowLayer = layer('window', 4, (_, t) =>
    windowView(state.time, t, state.reduceMotion ? 0 : panX),
  );
  layer('board', 6, board);
  const calendar = layer('calendar', 6.5, () => calendarSheet(state.now));
  layer('robot', 7, shelf);
  layer('pegboard', 8, pegboard);
  const wallClock = layer('clock', 9, () => clockFace(state.now));
  layer(null, 10, carpet);
  layer(null, 11, () => sunbeams(state.time));
  layer(null, 12, mediaUnit);
  layer('ps4', 13, () => ps4(state.ps4));
  const tvLayer = layer('tv', 14, (_, t) => tv(state, t));
  layer('handheld', 15, () => steamDeck(state.deckOn));
  layer('gamepad', 16, gamepad);
  layer(null, 20, desk);
  layer('lights', 22, () => lamp(state.lights));
  const dust = layer(null, 22.5, (_, t) => lampDust(t));
  layer(null, 23, mount);
  const portraitLayer = layer('portrait', 24, (_, t) => sideScreen(state, t));
  const monitorLayer = layer('computer', 25, (_, t) => mainScreen(state, t));
  layer('laptop', 26, () => laptop(state.laptop, state.sleeping));
  layer('mini', 27, () => macMini(!state.laptop));
  layer('kvm', 28, () => kvm(state.laptop));
  layer('keyboard', 29, keyboard);
  layer('coffee', 30, () => state.time === 'morning' && coffee(state.empty));
  layer('music', 31, headphones);
  layer('bag', 34, () => laptopBag(state.bagOpen));
  const sheet = new Image();
  const plush = () => plushAt(state, performance.now());
  // Smoke billows behind and in front of the chair. Everything else around
  // Dedenne stays in front.
  const drift = (behind) => () => {
    if (state.reduceMotion) return;
    const now = performance.now();
    const { puffs, sparks } = effects(state.push?.motion, now);
    const [x, y] = seat;
    const spot = ({ u, d, h }) => [x + u, y + d / 2 - h];
    for (const p of puffs) {
      if (p.d < 0 !== behind) continue;
      const [a, b] = spot(p);
      const r = Math.round(p.size);
      if (!r) rect(a, b, 1, 1, p.color);
      else {
        oval(Math.round(a), Math.round(b), r, r, p.shade);
        oval(Math.round(a), Math.round(b) - 1, r - 1, r - 1, p.color);
      }
    }
    for (const p of sparks)
      if (p.d < 0 === behind) rect(...spot(p), p.size, p.size, p.color);
    if (behind) return;
    const pose = state.motion && chairPose(state.motion, now);
    for (const { rows, u, h, color } of marks(plush()))
      glyph(
        rows,
        x + u + (pose ? pose.offset : 0),
        y - 45 - h - (pose ? pose.lift - pose.sink : 0),
        color,
      );
  };
  const smokeBehind = layer(null, 44, drift(true), true);
  const chairLayer = layer('chair', 45, (ctx) => {
    const moment = plush();
    const pose =
      state.motion && !state.reduceMotion
        ? chairPose(state.motion, performance.now())
        : undefined;
    chair(
      ctx,
      sheet,
      spriteCell(moment.mood, moment.age, pose?.angle),
      state.reduceMotion ? 0 : plushPose(moment.mood, moment.age).hop,
      pose,
    );
  });
  const smokeFront = layer(null, 46, drift(false), true);
  function restChair() {
    paintChair();
    // Trace a new expression, but not every breath or step of a spin.
    retrace('chair');
  }
  function paintChair() {
    chairLayer.paint();
    smokeBehind.plane.visible =
      !state.reduceMotion && plush().mood !== 'asleep';
    smokeFront.plane.visible = !state.reduceMotion;
    for (const smoke of [smokeBehind, smokeFront])
      if (smoke.plane.visible) smoke.paint();
    dirty = true;
  }
  sheet.onload = restChair;
  sheet.src = sheetURL;
  const lightLayer = layer(null, 60, () => {
    if (state.time === 'morning') {
      glow(84, 110, 76, '#ffdd69', 0.41);
      glow(148, 215, 122, '#ffb13e', 0.3, 0.62);
    } else if (state.time === 'day') {
      glow(85, 133, 81, '#b6e4d4', 0.18);
    } else if (state.time === 'sunset') {
      glow(92, 138, 92, '#ff7d38', 0.46);
    } else glow(95, 132, 90, '#525ad9', 0.26);
    if (state.lights) {
      glow(245, 112, 96, '#ff9027', 0.42);
      glow(218, 186, 111, '#ff8733', 0.14);
      glow(253, 245, 91, '#ff9941', 0.18);
      glow(245, 121, 38, '#ffc544', 0.26);
    }
    if (
      !state.sleeping &&
      (state.time === 'night' || state.time === 'sunset' || !state.lights)
    ) {
      glow(146, 178, 61, '#559fff', 0.26, 0.5);
      if (state.portraitOn) glow(196, 144, 38, '#9cb4ff', 0.17);
    }
    if (state.channel !== 'off') {
      const color = channelColor[state.channel];
      glow(397, 207, 83, color, 0.18);
      glow(393, 253, 51, color, 0.27, 0.27);
    }
  });
  const fx = layer(null, 62, (_, t) => {
    fx.plane.visible =
      state.playing || (state.time === 'morning' && !state.empty);
    if (state.time === 'morning' && !state.empty)
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 6; i++) {
          const a = Math.floor((i * 3 + t * 8 + j * 7) % 18);
          rect(
            mug[0] - 3 + j * 5 + Math.sin(a * 0.51 + t * 2) * 1.7,
            mug[1] - 18 - a,
            a > 13 ? 1 : 2,
            2,
            a > 12 ? '#fff4dc77' : '#fff9e3df',
          );
        }
    if (state.playing)
      for (let i = 0; i < 2; i++) {
        const v = (t * 14 + i * 14) % 28;
        const x = cans[0] + Math.sin(v * 0.2) * 6 + i * 7,
          y = cans[1] - 16 - v;
        oval(x, y, 2, 1, '#ffec90', '#61243a');
        rect(x + 2, y - 6, 1, 7, '#ffec90');
        rect(x + 3, y - 6, 2, 2, '#ffec90');
      }
  });
  let aspect,
    viewHeight,
    zoom = 0,
    dirty = true;
  let panX = 0,
    panY = 0,
    targetX = 0,
    targetY = 0;
  let homeX = 0,
    homeY = 0,
    shift = 0,
    homeShift = 0,
    frameSize,
    width,
    viewport,
    onViewChange;
  function aim(x, y) {
    targetX = homeX + x;
    targetY = homeY + y;
  }
  const look = dragToLook(canvas, signal, {
    // A cropped room still slides under a finger with reduced motion.
    locked: () => zoom > 0 || (state.reduceMotion && !frameSize.spare),
    grab: () => [homeX, homeY, homeShift],
    turn([fromX, fromY, fromShift], dx, dy) {
      const [slid, rest] = slideRoom(fromShift, dx, frameSize);
      homeShift = slid;
      if (state.reduceMotion) return;
      homeX = T.MathUtils.clamp(fromX + rest * 4, -1.5, 1.5);
      homeY = T.MathUtils.clamp(fromY - dy * 4, -1.5, 1.5);
      aim(0, 0);
    },
    hover(x, y) {
      if (!state.reduceMotion) aim(x, y);
    },
  });
  // Hovering only shifts the depth. A longer drag also slides the room along.
  const slide = (pan) => Math.sign(pan) * Math.max(0, Math.abs(pan) - 0.5) * 30;
  function recenter() {
    homeX = homeY = homeShift = 0;
    aim(0, 0);
  }
  // Flat artwork cannot turn, so slide toward the desk or the TV.
  function turn(direction) {
    const { spare } = frameSize;
    homeX = T.MathUtils.clamp(homeX - direction * 1.5, -1.5, 1.5);
    homeShift = T.MathUtils.clamp(homeShift + direction * spare, -spare, spare);
    aim(0, 0);
  }
  function reveal(name) {
    homeShift = slideToward(bounds(name), width, shift, frameSize);
  }
  function settle(step) {
    panX += (targetX - panX) * step;
    panY += (targetY - panY) * step;
    shift += (homeShift - shift) * step;
    move(zoom);
  }
  function resize(w, h) {
    width = w;
    viewport = h;
    aspect = w / h;
    frameSize = frameRoom(w, h);
    const { tall, spare } = frameSize;
    shift = homeShift = T.MathUtils.clamp(homeShift, -spare, spare);
    viewHeight = tall;
    // Match the art grid at rest, even on high-density displays.
    canvas.width = Math.round(viewHeight * aspect);
    canvas.height = Math.round(viewHeight);
    move(zoom);
    // Resizing clears the canvas. Fill it before the browser paints.
    render();
  }
  function move(value) {
    const screen = monitor;
    zoom = value;
    let height =
      viewHeight * (1 - zoom) + Math.min(screen.h, screen.w / aspect) * zoom;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.left = (-height * aspect) / 2;
    camera.right = -camera.left;
    camera.position.set(
      (screen.x - W / 2) * zoom + (shift - slide(panX)) * (1 - zoom),
      4 + (H / 2 - screen.y - 4) * zoom - slide(panY) * (1 - zoom),
      600,
    );
    camera.updateProjectionMatrix();
    // Straighten the monitor as the camera settles directly in front of it.
    camera.projectionMatrix.elements[1] = -(zoom * zoom) / height;
    // Project a subtle parallax around the desk depth as the pointer moves.
    const m = camera.projectionMatrix.elements;
    m[8] = (0.24 * panX * (1 - zoom)) / height / aspect;
    m[9] = (0.18 * panY * (1 - zoom)) / height;
    m[12] += 580 * m[8];
    m[13] += 580 * m[9];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    if (!zoom) onViewChange?.();
    dirty = true;
  }
  function projectLayer(x, y, z) {
    const v = new T.Vector3(x - W / 2, H / 2 - y, z).project(camera);
    return [((v.x + 1) * width) / 2, ((1 - v.y) * viewport) / 2];
  }
  const named = (name) => layers.find((layer) => layer.name === name);
  function project(name, x, y) {
    return projectLayer(x, y, named(name).plane.position.z);
  }
  function bounds(name) {
    const { art, plane } = named(name);
    // Morning coffee has no artwork before its first morning.
    const { left, top, right, bottom } = art ?? {
      left: mug[0],
      top: mug[1],
      right: mug[0],
      bottom: mug[1],
    };
    const [l, t] = projectLayer(left, top, plane.position.z),
      [r, b] = projectLayer(right, bottom, plane.position.z);
    return { left: l, top: t, right: r, bottom: b };
  }
  // Trace the sprite once. Later frames only copy the tracing.
  const tracing = document.createElement('canvas').getContext('2d');
  let marked,
    traced = false;
  function highlight(name) {
    marked = name && named(name);
    traced = false;
    dirty = true;
  }
  function retrace(...names) {
    if (marked && (!names.length || names.includes(marked.name)))
      traced = false;
  }
  function drawOutline(ctx) {
    // A chair in motion leaves its outline behind.
    if (!marked?.plane.visible) return;
    if (marked === chairLayer && state.motion && !state.reduceMotion) return;
    if (!traced) traceSprite(marked.ctx, tracing);
    traced = true;
    placeLayer(ctx, marked);
    ctx.drawImage(tracing.canvas, marked.left, marked.top);
  }
  function boardPoint(x, y) {
    const [cx, cy] = project('board', ...corkCenter);
    const scale = viewport / (camera.top * 2);
    return [(x - cx) / scale, (y - cy - (x - cx) / 2) / scale];
  }
  function pick(x, y) {
    // Raycaster assumes a straight view. Follow the slant of the parallax instead.
    const u = (x / width) * 2 - 1,
      v = 1 - (y / viewport) * 2;
    ray.ray.origin.set(u, v, -1).unproject(camera);
    ray.ray.direction
      .set(u, v, 1)
      .unproject(camera)
      .sub(ray.ray.origin)
      .normalize();
    for (const { name, plane, ctx } of [...layers].reverse()) {
      if (!name || !plane.visible) continue;
      const uv = ray.intersectObject(plane)[0]?.uv;
      if (!uv) continue;
      plane.material.map.transformUv(uv);
      const column = uv.x * ctx.canvas.width,
        row = uv.y * ctx.canvas.height;
      if (ctx.getImageData(column, row, 1, 1).data[3] > 145) return name;
    }
  }
  const hit = (x, y, reach = 2) => nearby(x, y, reach, pick);
  function refreshClock(dateChanged) {
    if (dateChanged) calendar.paint();
    wallClock.paint();
    dirty = true;
  }
  // Keep rapid taps responsive by redrawing just the changed props and their lighting.
  function refresh(...objects) {
    for (const layer of layers) {
      if (
        !objects.length ||
        objects.includes(layer.name) ||
        layer === fx ||
        layer === lightLayer
      )
        layer.paint();
    }
    dust.plane.visible = state.lights && !state.reduceMotion;
    if (state.reduceMotion && frameSize) {
      aim(0, 0);
      settle(1);
    }
    retrace(...objects);
    dirty = true;
  }
  // A canvas compositor preserves the same Three.js projection on devices without WebGL 2.
  function render() {
    scene.updateMatrixWorld();
    const ctx = fallback;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    for (const layer of layers) {
      if (!layer.plane.visible) continue;
      layer.plane.material.map.updateMatrix();
      placeLayer(ctx, layer);
      ctx.drawImage(layer.ctx.canvas, layer.left, layer.top);
    }
    drawOutline(ctx);
  }
  function placeLayer(ctx, { plane }) {
    const [x, y] = projectLayer(0, 0, plane.position.z);
    const scale = canvas.height / (camera.top * 2);
    ctx.setTransform(
      scale,
      zoom * zoom * scale * 0.5,
      0,
      scale,
      (x * canvas.width) / width,
      (y * canvas.height) / viewport,
    );
  }
  const wakingDue = every(1000 / 24),
    dozingDue = every(1000 / 8),
    outsideDue = every(1000 / 6, 10),
    mainDue = every(1000 / 12),
    sideDue = every(1000 / 12, 21),
    tvDue = every(1000 / 12, 42),
    dustDue = every(1000 / 12, 63);
  let request,
    previous = 0;
  function animate(t) {
    seconds = t / 1000;
    // Follow every frame of a push, then ease off as Dedenne settles.
    const dozing = plush().mood === 'asleep';
    const waking = wakingDue(t),
      breathing = dozingDue(t);
    if (state.motion || (dozing ? breathing : waking)) paintChair();
    // Stepped animation on the native pixel grid. Wake only the visible
    // programs, with a slower cadence for the distant scenery.
    if (outsideDue(t)) {
      windowLayer.paint();
      dirty = true;
    }
    if (mainDue(t) && !state.sleeping) {
      monitorLayer.paint();
      dirty = true;
    }
    if (sideDue(t) && !state.sleeping && state.portraitOn) {
      portraitLayer.paint();
      dirty = true;
    }
    if (tvDue(t) && state.channel !== 'off') {
      tvLayer.paint();
      dirty = true;
    }
    if (dustDue(t)) {
      if (state.lights) dust.paint();
      if (fx.plane.visible) fx.paint();
      dirty = true;
    }
  }
  function frame(t) {
    request = requestAnimationFrame(frame);
    if (parent.hidden || document.hidden) return;
    const blend = 1 - Math.exp(-(t - previous) / (look.dragging() ? 24 : 110));
    previous = t;
    const difference =
      Math.abs(targetX - panX) +
      Math.abs(targetY - panY) +
      Math.abs(homeShift - shift) / 20;
    if (difference > 0.005) settle(state.reduceMotion ? 1 : blend);
    if (!state.reduceMotion) animate(t);
    if (dirty) {
      render();
      dirty = false;
    }
  }
  watchSize(parent, signal, resize);
  refresh();
  frame(0);
  function dispose() {
    cancelAnimationFrame(request);
    disposal.abort();
    canvas.remove();
  }
  return {
    move,
    refresh,
    refreshClock,
    hit,
    project,
    bounds,
    boardPoint,
    canvas,
    restChair,
    recenter,
    turn,
    reveal,
    highlight,
    dispose,
    onOrbit(callback) {
      onViewChange = callback;
    },
    solid: false,
  };
}
