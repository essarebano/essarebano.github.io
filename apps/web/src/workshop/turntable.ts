import * as T from 'three';

/** The steps that turn plain shapes into the art on the site. */
export const steps = ['blocks', 'color', 'light', 'pixels', 'outline'] as const;
export type Step = (typeof steps)[number];

/** Something to show on the turntable */
export interface Model {
  /** What the camera looks at. It is measured when left out. */
  box?: T.Box3;
  /** Moves the model to a moment in milliseconds. */
  update?: (now: number) => void;
  outline?: {
    resize: (width: number, height: number) => void;
    show: (name?: string) => void;
  };
  /** The name that the outline draws around */
  name?: string;
  /** Calls back when a part that loads later has joined the model. */
  grown?: (again: () => void) => void;
  /** Sets the lights of the piece's own part of the site. */
  light?: (lights: Lights) => void;
  dispose?: () => void;
}
export interface Lights {
  sky: T.HemisphereLight;
  sun: T.DirectionalLight;
}
export interface Look {
  step: Step;
  /** Whether the model moves */
  playing: boolean;
  /** Whether the turntable turns by itself */
  turning: boolean;
  /** An exact moment shared with the accompanying drawing, in milliseconds. */
  frameTime?: number;
}

const elevation = Math.PI / 6;
const grey = new T.MeshLambertMaterial({ color: '#c9bfc9', flatShading: true });
/** The largest art pixel, in CSS pixels */
const largest = 7;

/** Shows one model through the camera that the office uses. */
export function createTurntable(
  stage: HTMLElement,
  make: (root: T.Group, lights: Lights) => Model,
  look: Look,
  /** The angle to start from, in radians */
  from: number,
  turned: (yaw: number) => void,
) {
  // A lost context stays with its canvas, so every visit gets a new one.
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    stencil: true,
  });
  if (!context) return;
  stage.append(canvas);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.BasicShadowMap;
  // Light adds itself to what lies behind it, so nothing may be see-through.
  renderer.setClearColor(
    getComputedStyle(stage).getPropertyValue('--plum').trim() || '#3b2b52',
    1,
  );
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  const lights = {
    sky: new T.HemisphereLight('#ffffff', '#c789a0', 2),
    sun: new T.DirectionalLight('#fff6e9', 2),
  };
  const { sky, sun } = lights;
  const root = new T.Group();
  scene.add(root, sky, sun, sun.target);
  const model = make(root, lights);
  model.update?.(look.frameTime ?? performance.now());
  root.updateMatrixWorld(true);
  const box = model.box ?? measure(root);
  const centre = box.getCenter(new T.Vector3());
  const size = box.getSize(new T.Vector3());
  // The same frame fits the piece from every side.
  const across = Math.hypot(size.x, size.z);
  const wide = across * 1.06;
  const tall =
    (size.y * Math.cos(elevation) + across * Math.sin(elevation)) * 1.06;
  const reach = Math.max(across, size.y);

  sun.position.copy(centre).add(new T.Vector3(-109, 370, 193));
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: 1,
    far: 440 + reach * 2,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.48;
  sun.shadow.bias = -0.0003;

  let yaw = from;
  let goal = from;
  let tilt = 0;
  let dirty = true;
  let step: Step | undefined;

  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    const room = Math.min(w / wide, h / tall);
    // One unit of the drawing is one art pixel, shown as whole screen pixels.
    const pixel = room >= 1 ? Math.min(largest, Math.floor(room)) : room;
    const smooth = step === 'blocks' || step === 'color' || step === 'light';
    const density = smooth ? window.devicePixelRatio : 1 / pixel;
    const columns = Math.max(1, Math.round(w * density));
    const rows = Math.max(1, Math.round(h * density));
    renderer.setSize(columns, rows, false);
    camera.right = w / pixel / 2;
    camera.top = h / pixel / 2;
    camera.left = -camera.right;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    model.outline?.resize(columns, rows);
    dirty = true;
  }

  const kept = new Map<T.Mesh, T.Material | T.Material[]>();
  function build(next: Step) {
    if (step === next) return;
    step = next;
    for (const [mesh, material] of kept) mesh.material = material;
    kept.clear();
    model.light?.(lights);
    const plain = next === 'blocks' || next === 'color';
    renderer.shadowMap.enabled = !plain;
    if (next === 'color') {
      sky.color.set('#ffffff');
      sky.groundColor.set('#ffffff');
      sky.intensity = Math.PI;
      sun.intensity = 0;
    }
    root.traverse((one) => {
      if (one instanceof T.Sprite || (one instanceof T.Mesh && isSoft(one)))
        one.layers.set(plain ? 1 : 0);
      else if (next === 'blocks' && one instanceof T.Mesh) {
        kept.set(one, one.material);
        one.material = grey;
      }
    });
    model.outline?.show(next === 'outline' ? model.name : undefined);
    resize();
  }

  function draw() {
    const angle = Math.PI / 4 - yaw;
    camera.position
      .setFromSphericalCoords(
        reach * 2 + 200,
        Math.PI / 2 - elevation - tilt,
        angle,
      )
      .add(centre);
    camera.lookAt(centre);
    renderer.render(scene, camera);
    dirty = false;
  }

  let grabbed: { x: number; y: number; yaw: number; tilt: number } | undefined;
  const signal = new AbortController();
  const listen = <K extends keyof HTMLElementEventMap>(
    type: K,
    act: (event: HTMLElementEventMap[K]) => void,
  ) => stage.addEventListener(type, act, { signal: signal.signal });
  listen('pointerdown', (event) => {
    if (event.button) return;
    grabbed = { x: event.clientX, y: event.clientY, yaw, tilt };
    stage.setPointerCapture(event.pointerId);
  });
  listen('pointermove', (event) => {
    if (!grabbed) return;
    yaw = goal = grabbed.yaw + (event.clientX - grabbed.x) / 90;
    tilt = T.MathUtils.clamp(
      grabbed.tilt + (event.clientY - grabbed.y) / 260,
      -0.35,
      0.8,
    );
    turned(yaw);
    dirty = true;
  });
  const release = () => (grabbed = undefined);
  listen('pointerup', release);
  listen('pointercancel', release);

  const watch = new ResizeObserver(() => {
    resize();
    draw();
  });
  watch.observe(stage);

  build(look.step);
  model.grown?.(() => {
    const now = look.step;
    step = undefined;
    build(now);
  });
  let previous = performance.now();
  let request = requestAnimationFrame(function frame(now) {
    request = requestAnimationFrame(frame);
    const passed = now - previous;
    if (passed < 30) return;
    previous = now;
    if (look.turning && !grabbed) goal += Math.min(passed, 100) / 2600;
    if (goal !== yaw) {
      yaw =
        look.turning || Math.abs(goal - yaw) < 0.002
          ? goal
          : yaw + (goal - yaw) * (1 - Math.exp(-passed / 90));
      turned(yaw);
      dirty = true;
    }
    if (look.playing && look.frameTime === undefined) {
      model.update?.(performance.now());
      dirty = true;
    }
    if (dirty) draw();
  });

  return {
    set(next: Look) {
      if (next.frameTime !== undefined && next.frameTime !== look.frameTime)
        model.update?.(next.frameTime);
      look = next;
      build(next.step);
      dirty = true;
    },
    /** Turns to an angle. `level` also takes the camera back to its height. */
    face(next: number, level = false) {
      goal = next;
      if (level) tilt = 0;
      // Without motion the piece faces its new way at once.
      if (!look.playing) turned((yaw = goal));
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(request);
      signal.abort();
      watch.disconnect();
      model.dispose?.();
      for (const [mesh, material] of kept) mesh.material = material;
      scene.traverse((one) => {
        if (!(one instanceof T.Mesh)) return;
        one.geometry.dispose();
        // Shared materials and pictures would keep this renderer in memory.
        // They are uploaded again wherever they are still in use.
        for (const material of [one.material, one.customDepthMaterial].flat()) {
          if (!material) continue;
          if ('map' in material) (material.map as T.Texture | null)?.dispose();
          material.dispose();
        }
      });
      grey.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
export type Turntable = NonNullable<ReturnType<typeof createTurntable>>;

/** Shadows and light around a piece, not the piece itself */
function isSoft({ material }: T.Mesh) {
  return !Array.isArray(material) && material.transparent;
}

function measure(root: T.Object3D) {
  const box = new T.Box3();
  root.traverseVisible((one) => {
    if (!(one instanceof T.Mesh) || isSoft(one)) return;
    one.geometry.computeBoundingBox();
    box.union(one.geometry.boundingBox!.clone().applyMatrix4(one.matrixWorld));
  });
  return box;
}
