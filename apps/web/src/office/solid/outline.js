import * as T from 'three';

// Draw a light and a dark line around whatever the object covers on screen.
// Its shape goes to the stencil first. Four copies of it, moved a few pixels
// toward each corner, then fill only what lies outside.
const pixel = { value: new T.Vector2() };
function material(reach, color, stencil) {
  return new T.ShaderMaterial({
    uniforms: {
      pixel,
      reach: { value: reach },
      color: { value: new T.Color(color) },
    },
    vertexShader: `
      uniform vec2 pixel;
      uniform float reach;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 corner = vec2(gl_InstanceID % 2, gl_InstanceID / 2) * 2.0 - 1.0;
        gl_Position.xy += reach * corner * pixel;
      }`,
    fragmentShader: `
      uniform vec3 color;
      void main() {
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    ...stencil,
  });
}
const outside = { stencilFunc: T.NotEqualStencilFunc };
/** @type {[copies: number, look: T.Material][]} */
const passes = [
  [
    1,
    material(0, '#000000', {
      colorWrite: false,
      stencilZPass: T.ReplaceStencilOp,
    }),
  ],
  [4, material(3, '#1c142d', outside)],
  [4, material(2, '#fff6c9', outside)],
];

/** Returns a function that outlines one named object of the room, or none. */
export function outlines(root) {
  const outlined = new Map();
  let shown = [];
  // Plain meshes share their geometry with the lines, which follow every move.
  function trace(mesh) {
    if (!outlined.has(mesh))
      outlined.set(
        mesh,
        passes.map(([copies, look], order) => {
          const geometry = new T.InstancedBufferGeometry();
          geometry.instanceCount = copies;
          geometry.index = mesh.geometry.index;
          geometry.setAttribute('position', mesh.geometry.attributes.position);
          geometry.drawRange = mesh.geometry.drawRange;
          const line = new T.Mesh(geometry, look);
          line.renderOrder = 100 + order;
          line.frustumCulled = false;
          line.raycast = () => {};
          mesh.add(line);
          return line;
        }),
      );
    return outlined.get(mesh);
  }
  return {
    resize: (width, height) => pixel.value.set(2 / width, 2 / height),
    show(name) {
      for (const line of shown) line.visible = false;
      shown = [];
      const object = name && root.getObjectByName(name);
      object?.traverse((o) => {
        if (o.isMesh && !o.material.transparent && !o.userData.shapeless)
          shown.push(o);
      });
      shown = shown.flatMap(trace);
      for (const line of shown) line.visible = true;
    },
  };
}
