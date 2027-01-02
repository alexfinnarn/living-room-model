import { height as ceilingY, sx, sz } from "./dimensions.js";
import { scene, loading, glossy, lit, views, free } from "./scene.js";
import { applyLayout } from "./lightmap.js";
import { ideas, materials, parse, show } from "./cat-furniture.js";
import { scale } from "./baked/lightmap.json";
import image_light from "./baked/lightmap.webp";
import layout from "./baked/layout.bin";
import * as T from "three/webgpu";
const $ = (s) => document.querySelector(s),
  cam = new T.PerspectiveCamera(72, 1, 0.025, 30);
// Startup: WebGPU renderer with automatic WebGL 2 fallback.
const renderer = new T.WebGPURenderer({
  canvas: $("canvas"),
  antialias: true,
  forceWebGL: !navigator.gpu,
});
renderer.toneMapping = T.AgXToneMapping;
renderer.toneMappingExposure = 2.8;
let dirty = true;
loading.onProgress = () => (dirty = true);
const loaded = new Promise((done) => (loading.onLoad = done));

// Attach the pre-baked ray-traced light map. The image stores irradiance
// divided by scale; UV1 layouts are stored separately so packing matches.
async function illuminate() {
  if (!(await applyLayout(lit, layout))) {
    console.warn("The baked light does not fit this scene. Run npm run bake.");
    scene.add(new T.HemisphereLight(0xfff5e6, 0xbfa991, 3));
    return;
  }
  const map = await new T.TextureLoader().loadAsync(image_light);
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = false;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  map.channel = 1;
  for (const { material } of lit) {
    material.lightMap = map;
    material.lightMapIntensity = scale;
  }
}
// Dark glossy surfaces show little baked light, so they mirror the room instead.
// It is captured once from standing height after every image has loaded.
function reflect() {
  const target = new T.CubeRenderTarget(256, { type: T.HalfFloatType }),
    eye = new T.CubeCamera(0.05, 20, target);
  eye.position.set(0, 1.2, 0);
  eye.update(renderer, scene);
  for (const m of [...glossy, ...materials]) {
    m.envMap = target.texture;
    m.needsUpdate = true;
  }
  dirty = true;
}
// Camera, wall sliding and touch navigation.
let x,
  z,
  yaw,
  pitch,
  eye = 1.48;
const keys = new Set();
function jump(i) {
  [x, z, yaw, pitch] = views[i];
  eye = i === 3 ? 1.05 : i === 4 ? 1.15 : 1.48;
  dirty = true;
  document
    .querySelectorAll("nav button")
    .forEach((v, j) => v.classList.toggle("on", i === j));
}
jump(0);
// Cat furniture to try out. The address names the idea, so it can be shared.
function choose(idea) {
  show(scene, idea);
  for (const b of document.querySelectorAll("[data-cat]")) {
    b.classList.toggle("on", b.dataset.cat === idea);
    b.setAttribute("aria-pressed", b.dataset.cat === idea);
  }
  $("#note").hidden = idea === "none";
  dirty = true;
}
for (const [idea, { name }] of Object.entries(ideas)) {
  const b = document.createElement("button");
  b.textContent = name;
  b.dataset.cat = idea;
  b.onclick = () => {
    history.replaceState(null, "", idea === "none" ? "#" : "#cat=" + idea);
    choose(idea);
  };
  $("#cat").append(b);
}
onhashchange = () => choose(parse(location.hash.slice(1)));
document
  .querySelectorAll("nav button")
  .forEach((v, i) => (v.onclick = () => jump(i)));
onkeydown = (e) => {
  // Let browser/OS shortcuts (Cmd+H, Cmd+1, Ctrl+R, etc.) pass through.
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  let k = e.key.toLowerCase();
  keys.add(k);
  if ("12345".includes(k)) jump(+k - 1);
  if (k === "h") document.body.classList.toggle("hide");
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onblur = () => keys.clear();
const cv = $("canvas");
let px, py;
cv.onpointerdown = (e) => {
  cv.setPointerCapture(e.pointerId);
  px = e.clientX;
  py = e.clientY;
};
cv.onpointermove = (e) => {
  if (!cv.hasPointerCapture(e.pointerId)) return;
  yaw -= (e.clientX - px) * 0.004;
  pitch = Math.max(-1.46, Math.min(1.46, pitch - (e.clientY - py) * 0.004));
  px = e.clientX;
  py = e.clientY;
  dirty = true;
};
for (const v of document.querySelectorAll("[data-k]")) {
  v.onpointerdown = (e) => {
    v.setPointerCapture(e.pointerId);
    keys.add(v.dataset.k);
  };
  v.onlostpointercapture = () => keys.delete(v.dataset.k);
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 87 : 71;
  cam.updateProjectionMatrix();
  dirty = true;
}
// Render on demand when input, resize, or texture loading marks the frame dirty.
let prev = 0;
function frame(now) {
  const dt = Math.min(0.055, (now - prev) / 1000);
  prev = now;
  if (keys.size) {
    const f = keys.has("w") - keys.has("s"),
      r = keys.has("d") - keys.has("a"),
      v = (dt * 1.37) / Math.max(1, Math.hypot(f, r));
    yaw += dt * 1.7 * (keys.has("arrowleft") - keys.has("arrowright"));
    pitch = Math.min(
      1.46,
      Math.max(
        -1.46,
        pitch + dt * (keys.has("arrowup") - keys.has("arrowdown")),
      ),
    );
    const a = x + (v * (r * Math.cos(yaw) - f * Math.sin(yaw))) / sx,
      c = z - (v * (r * Math.sin(yaw) + f * Math.cos(yaw))) / sz;
    if (free(a, z)) x = a;
    if (free(x, c)) z = c;
    eye = Math.max(
      0.69,
      Math.min(ceilingY - 0.12, eye + dt * (keys.has("e") - keys.has("q"))),
    );
    dirty = true;
  }
  if (dirty) {
    cam.position.set(x * sx, eye, z * sz);
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    renderer.render(scene, cam);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
Promise.all([renderer.init(), illuminate(), loaded])
  .then(() => {
    onresize = resize;
    resize();
    reflect();
    // After the reflection, so that nothing new appears in it.
    onhashchange();
    frame(0);
    $("output").remove();
  })
  .catch((e) => ($("output").textContent = e.message));
