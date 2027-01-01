import { sleeping } from '../hamster/mood';
import * as T from 'three';
import { group, bake, heightScale } from './parts';
import { wall, pegboard, interior } from './interior';
import { desk, accessories, media } from './workstation';
import { seat } from './seat';
import { deskWork, hammyAt, seatAt } from '../hamster/routine';
import { lighting, particles } from './lighting';
import { outlines } from './outline';
import {
  aircon,
  breeze,
  cabinet,
  door,
  entry,
  fan,
  lounge,
  wallHanging,
} from './lounge';
import { cork, floor, places, wallOf } from '../layout';
import {
  dragToLook,
  createPace,
  every,
  frameRoom,
  nearby,
  slideRoom,
  slideToEdge,
  staysInView,
  slideToward,
  watchSize,
} from '../view';
/** @import { OfficeState } from '../state' */

const centre = new T.Vector3(floor.w / 2, 77 * heightScale, floor.d / 2);
// What the camera can move to: the middle of each screen, how much of it to
// show, which wall it hangs on and how far to look down at it. The couch stands
// in front of the TV.
const closeUps = {
  computer: {
    centre: new T.Vector3(19, 103 * heightScale, 112),
    size: [72, 40 * heightScale],
    wall: 1,
    above: 0,
  },
  tv: {
    centre: new T.Vector3(192, 70 * heightScale, 19),
    size: [87, 48 * heightScale],
    wall: -1,
    above: 0.25,
  },
};
const halfPi = Math.PI / 2,
  fullTurn = Math.PI * 2,
  quarterTurn = 420;
// The room on screen, in art pixels and with a little air around it
const size = { w: 685, h: 502 };

// The room is drawn small, one pixel to a unit, and then enlarged to the pixels of
// the screen. Each art pixel keeps the same size. Only its edge is blended where
// it falls inside a screen pixel.
function enlarger() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    /** @type {{ value: T.Texture | null }} */
    map: { value: null },
    size: { value: new T.Vector2() },
    zoom: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
    uniforms,
    vertexShader: `
      varying vec2 at;
      void main() {
        at = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec2 size, zoom;
      varying vec2 at;
      void main() {
        vec2 p = at * size;
        vec2 edge = floor(p + 0.5);
        vec2 q = edge + clamp((p - edge) * zoom, -0.5, 0.5);
        gl_FragColor = texture2D(map, q / size);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  scene.add(quad);
  /** @type {T.FramebufferTexture | null} */
  let art = null;
  let width, height;
  // Nothing to blend when the page itself enlarges the art by a whole number
  let direct = false;
  return {
    resize(renderer, columns, rows, w, h) {
      renderer.setSize(w, h, false);
      [width, height] = [w, h];
      art?.dispose();
      art = null;
      direct = w === columns && h === rows;
      if (direct) return;
      art = new T.FramebufferTexture(columns, rows);
      art.magFilter = art.minFilter = T.LinearFilter;
      uniforms.map.value = art;
      uniforms.size.value.set(columns, rows);
      uniforms.zoom.value.set(w / columns, h / rows);
    },
    render(renderer, room, view) {
      if (direct) {
        renderer.render(room, view);
        return;
      }
      const { x, y } = uniforms.size.value;
      renderer.setViewport(0, 0, x, y);
      renderer.setScissor(0, 0, x, y);
      renderer.setScissorTest(true);
      renderer.render(room, view);
      renderer.copyFramebufferToTexture(art);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      renderer.render(scene, camera);
    },
    dispose() {
      art?.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

/** @param {OfficeState} state */
export function createDiorama(parent, state, canvas, gl, onLost) {
  const disposal = new AbortController(),
    { signal } = disposal;
  const enlarge = enlarger();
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
  // Set while a button turns the room
  let turning = null;
  const { view: outside, walls, posts, opposite } = interior(root, state);
  const { date, dial } = wall(walls, state);
  pegboard(walls);
  const { main, side, notebook, input, status, mouse } = desk(root, state);
  const { broadcast, deck, led } = media(root, state);
  const updateProps = accessories(root, state);
  const moveSeat = seat(root, state, restChair);
  cabinet(walls.east);
  wallHanging(walls.south);
  const moves = [
    fan(root, state),
    aircon(walls.west, root, state),
    breeze(root, state),
    lounge(opposite, state),
    door(walls.east, state),
    entry(walls.east, state),
  ];
  // Returns whether anything is still in motion.
  function stir() {
    const now = performance.now();
    return moves.map((move) => move(now)).includes(true);
  }
  function swivel() {
    moveSeat(yaw);
    const work = state.work && deskWork(state, performance.now());
    mouse.position.x = work?.mouse ?? 0;
  }
  bake(root);
  // The window light comes from behind the far walls and shines past them.
  for (const wall of [walls.south, walls.east])
    for (const child of wall.children) child.castShadow = false;
  // Nor should the shade throw a patch of its own by the door.
  opposite.getObjectByName('lamp')?.traverse((o) => (o.castShadow = false));
  const { update: updateLights, face: lightFar } = lighting(scene, root, state);
  const dust = particles(root, state);
  const outline = outlines(root);

  /** The walls that stand for a camera at this angle. Edge-on, the walls around
   * the screens win. */
  function wallsAt(azimuth) {
    const [side, front] = [Math.sin(azimuth), Math.cos(azimuth)];
    return {
      north: front > -0.02,
      west: side > -0.02,
      south: front < -0.02,
      east: side < -0.02,
    };
  }
  // Walls between the camera and the room sink into the floor.
  const rise = { north: 1, west: 1, south: 0, east: 0 };
  /** @type {Record<string, boolean | number>} */
  let standing = { ...rise };
  function raise(step) {
    let moved = false;
    for (const name in rise) {
      const goal = Number(standing[name]);
      if (rise[name] === goal) continue;
      rise[name] += T.MathUtils.clamp(goal - rise[name], -step, step);
      moved = true;
    }
    return moved;
  }
  function showWalls() {
    const show = (object, amount) => {
      object.visible = amount > 0.01;
      object.scale.y = Math.max(amount, 0.01);
    };
    for (const name in walls) show(walls[name], rise[name]);
    for (const { post, beside } of posts)
      show(post, Math.max(...beside.map((name) => rise[name])));
    relight();
  }
  function relight() {
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }
  function restChair() {
    swivel();
    stir();
    relight();
  }
  function refreshClock(dateChanged) {
    if (dateChanged) date.paint();
    dial.paint();
    dirty = true;
  }
  function refresh(...objects) {
    if (state.reduceMotion) {
      // Keep the side of the room, but give up any angle in between.
      turning = null;
      homeYaw = quarter() * halfPi;
      homeTilt = seconds = 0;
      aim(0, 0);
      settle(1);
    }
    const all = !objects.length;
    if (all) {
      outside.paint(seconds, Math.sin(yaw) * 2);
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
    stir();
    if (['bag', 'coffee', 'door', 'couch'].some((key) => objects.includes(key)))
      relight();
    dirty = true;
  }
  let onViewChange;
  let closeUp = closeUps.computer;
  function move(amount, key) {
    if (key) closeUp = closeUps[key];
    zoom = amount;
    // Behind the login the room turns back, so the way out faces the desk.
    if (amount === 1) {
      turning = null;
      homeYaw = homeTilt = yaw = tilt = targetYaw = targetTilt = 0;
      homeShift = shift = 0;
    }
    const orbit = 1 - amount;
    // Stay above the chair until the screen fills the frame.
    const turn = amount ** 3;
    // Zoom in along the shorter way round, however often the room has turned.
    const angle = yaw - fullTurn * Math.round(yaw / fullTurn);
    const azimuth =
      Math.PI / 4 + orbit * angle + (closeUp.wall * turn * Math.PI) / 4;
    const elevation = T.MathUtils.lerp(Math.PI / 6 + tilt, closeUp.above, turn);
    const target = centre.clone().lerp(closeUp.centre, amount);
    camera.position
      .setFromSphericalCoords(680, halfPi - elevation, azimuth)
      .add(target);
    camera.lookAt(target);
    const [side, front] = [Math.sin(azimuth), Math.cos(azimuth)];
    standing = wallsAt(azimuth);
    lightFar(
      Math.max(0, -front, -side),
      T.MathUtils.clamp(side / 0.3, 0, 1),
      T.MathUtils.clamp(front / 0.3, 0, 1),
    );
    if (state.reduceMotion && raise(1)) showWalls();
    const [wide, tall] = closeUp.size;
    const span = height * orbit + Math.min(tall, wide / aspect) * amount;
    camera.top = span / 2;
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
    // Within reach of a whole number of screen pixels, frame the room to match.
    const screen = h * devicePixelRatio;
    let fits = false;
    frameSize = frameRoom(w, h, size, (tall) => {
      const exact = screen / Math.max(1, Math.round(screen / tall));
      fits = exact >= tall * 0.97 && exact <= tall * 1.03;
      return fits ? exact : tall;
    });
    const { tall, wide, spare } = frameSize;
    shift = homeShift = T.MathUtils.clamp(homeShift, -spare, spare);
    height = tall / Math.SQRT2;
    const columns = Math.round(wide),
      rows = Math.round(tall);
    enlarge.resize(
      renderer,
      columns,
      rows,
      fits ? columns : Math.max(columns, Math.round(w * devicePixelRatio)),
      fits ? rows : Math.max(rows, Math.round(screen)),
    );
    outline.resize(columns, rows);
    move(zoom);
    // Resizing clears the canvas. Fill it before the browser paints.
    draw();
  }
  // Keep accessible focus targets and close-ups attached to their objects.
  root.updateMatrixWorld(true);
  const boxes = new Map(),
    anchors = new Map();
  // Shadows and light reach further than the object they belong to.
  /** @returns {object is T.Mesh} */
  const isSolid = (object) => object.isMesh && !object.material.transparent;
  function boxOf(object) {
    const box = new T.Box3();
    object.traverse((o) => {
      if (!isSolid(o)) return;
      o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox)
        box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    return box;
  }
  root.traverse((object) => {
    if (!object.name || boxes.has(object.name)) return;
    const box = boxOf(object);
    boxes.set(object.name, box);
    anchors.set(object.name, box.getCenter(new T.Vector3()));
  });
  for (const [name, { x, y, z }] of Object.entries(places))
    anchors.set(name, new T.Vector3(x, y * heightScale, z));
  const roamer = new T.Box3();
  function boxFor(name) {
    if (name !== 'hamster') return boxes.get(name);
    const spot = hammyAt(state, performance.now()).spot ?? seatAt;
    roamer.min.set(spot.x - 15, spot.y * heightScale, spot.z - 15);
    roamer.max.set(spot.x + 15, (spot.y + 40) * heightScale, spot.z + 15);
    return roamer;
  }
  const corner = new T.Vector3();
  function onScreen() {
    corner.project(camera);
    return [((corner.x + 1) * width) / 2, ((1 - corner.y) * viewport) / 2];
  }
  function project(name) {
    if (name === 'hamster') boxFor(name).getCenter(corner);
    else corner.copy(anchors.get(name));
    return onScreen();
  }
  function bounds(name) {
    const { min, max } = boxFor(name);
    // Leave room for his hearts and punctuation without shifting the focus point.
    if (name === 'hamster') max.y += 18 * heightScale;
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
    const point = new T.Vector3();
    ray.ray.intersectPlane(boardFace, point);
    return [point.x - cork.x, cork.y - point.y / heightScale];
  }
  function roomPoint(x, y, carry = false) {
    cast(x, y);
    // Carry him on a plane parallel to the screen in front of the furniture.
    // On release follow the same ray all the way to the rug.
    const p = ray.ray;
    const at = p.at(carry ? 365 : -p.origin.y / p.direction.y, new T.Vector3());
    return { x: at.x, y: at.y / heightScale - (carry ? 20 : 0), z: at.z };
  }
  function pick(x, y, ignoreHammy = false) {
    cast(x, y);
    // The nearest visible solid takes the click, including furniture
    // blocking an interactive object behind it.
    for (const { object } of ray.intersectObject(root)) {
      if (!isSolid(object)) continue;
      let name,
        visible = true;
      for (let o = /** @type {any} */ (object); o !== root; o = o.parent) {
        visible = visible && o.visible;
        if (o.name && name !== 'hamster') name = o.name;
      }
      if (visible && !(ignoreHammy && name === 'hamster')) return name;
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
      turning = null;
      homeYaw = fromYaw - rest * 2.2;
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
  /** Turn to a number of quarters, instantly without motion. */
  function turnTo(quarters, still = state.reduceMotion) {
    homeYaw = quarters * halfPi;
    homeTilt = 0;
    aim(0, 0);
    turning = still ? null : { yaw, tilt, shift, start: null };
    if (!still) return;
    settle(1);
    raise(1);
    showWalls();
  }
  const quarter = () => Math.round(homeYaw / halfPi);
  const facing = () => ((quarter() % 4) + 4) % 4;
  /** Returns whether the room turned, and did not only slide to its edge. */
  function rotate(direction) {
    const next = slideToEdge(homeShift, direction, frameSize);
    homeShift = next.shift;
    if (!next.turns) return false;
    // From an angle in between, finish the turn that is already under way.
    const at = homeYaw / halfPi;
    turnTo(direction > 0 ? Math.floor(at + 1.05) : Math.ceil(at - 1.05));
    return true;
  }
  /** Face one of the four views by the shorter way round. */
  function face(view, still) {
    const ahead = (((view - facing()) % 4) + 4) % 4;
    turnTo(quarter() + (ahead === 3 ? -1 : ahead), still);
  }
  function recenter() {
    homeShift = 0;
    turnTo(4 * Math.round(homeYaw / fullTurn));
  }
  /** Where an object ends up once the room has finished moving. */
  function boundsAhead(name) {
    const now = [yaw, tilt, shift];
    [yaw, tilt, shift] = [homeYaw, homeTilt, homeShift];
    move(zoom);
    const box = bounds(name);
    [yaw, tilt, shift] = now;
    move(zoom);
    return box;
  }
  /** Whether an object is in sight once the room has finished moving. */
  function shows(name) {
    const wall = wallOf[name];
    return (
      (!wall || wallsAt(Math.PI / 4 + homeYaw)[wall]) &&
      (!frameSize.spare || staysInView(boundsAhead(name), width, 0, frameSize))
    );
  }
  /** Turn an object that faces away towards the visitor, and slide to it. */
  function reveal(name) {
    const wall = wallOf[name];
    const at = Math.PI / 4 + homeYaw;
    const seen = {
      north: Math.cos(at),
      west: Math.sin(at),
      south: -Math.cos(at),
      east: -Math.sin(at),
    }[wall];
    if (seen < 0.2) face(wall === 'north' || wall === 'west' ? 0 : 2);
    if (!frameSize.spare) return;
    homeShift = slideToward(boundsAhead(name), width, homeShift, frameSize);
  }
  function settle(step) {
    yaw += (targetYaw - yaw) * step;
    tilt += (targetTilt - tilt) * step;
    shift += (homeShift - shift) * step;
    move(zoom);
  }
  function highlight(name) {
    // Hammy may have just left the chair or returned to it.
    swivel();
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
    request,
    stirring = false;
  let outsideDue = every(1000 / 6),
    programsDue = every(1000 / 12),
    wakingDue = every(1000 / 30);
  // A device that cannot draw this often gets fewer pictures, so that it still
  // answers quickly. Speed says more than a guess from the model or browser.
  const pace = createPace(() => {
    outsideDue = every(1000 / 3);
    programsDue = every(1000 / 6);
    wakingDue = every(1000 / 10);
  });
  function frame(t) {
    request = requestAnimationFrame(frame);
    if (parent.hidden || document.hidden) return pace.pause();
    pace.tick(t);
    const blend = 1 - Math.exp(-(t - previous) / (look.dragging() ? 24 : 110));
    if (raise(Math.min(1, (t - previous) / 260))) showWalls();
    previous = t;
    const difference =
      Math.abs(targetYaw - yaw) +
      Math.abs(targetTilt - tilt) +
      Math.abs(homeShift - shift) / 200;
    if (turning) {
      turning.start ??= t;
      const p = Math.min(1, (t - turning.start) / quarterTurn);
      const eased = p * p * (3 - 2 * p);
      yaw = T.MathUtils.lerp(turning.yaw, targetYaw, eased);
      tilt = T.MathUtils.lerp(turning.tilt, targetTilt, eased);
      shift = T.MathUtils.lerp(turning.shift, homeShift, eased);
      if (p === 1) turning = null;
      move(zoom);
    } else if (difference > 0.0005) settle(state.reduceMotion ? 1 : blend);
    if (!state.reduceMotion) {
      // Follow every frame of a push, then ease off as the hamster settles.
      const waking = wakingDue(t);
      const dozing = sleeping(hammyAt(state, performance.now()).mood);
      if (state.motion) restChair();
      else if (waking && !dozing) {
        swivel();
        dirty = true;
      }
      if (waking && (stir() || stirring)) {
        // One more pass after everything stops leaves it exactly at rest.
        stirring = stir();
        dirty = true;
        if (dozing && !state.motion) renderer.shadowMap.needsUpdate = true;
      }
      seconds = t / 1000;
      // Each render draws the whole room, so repaint its screens together.
      if (outsideDue(t)) {
        outside.paint(seconds, Math.sin(yaw) * 2);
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
    enlarge.render(renderer, scene, camera);
    dirty = false;
  }
  watchSize(parent, signal, resize);
  showWalls();
  refresh();
  frame(0);
  function dispose() {
    cancelAnimationFrame(request);
    clearTimeout(lossTimer);
    disposal.abort();
    enlarge.dispose();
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
    roomPoint,
    dropTarget: (x, y) => pick(x, y, true),
    facingYaw: () => yaw,
    onOrbit(callback) {
      onViewChange = callback;
    },
    hit,
    refresh,
    refreshClock,
    restChair,
    recenter,
    rotate,
    face,
    facing,
    shows,
    reveal,
    highlight,
    dispose,
    solid: true,
  };
}
