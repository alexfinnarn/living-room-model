import * as T from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sx, sz } from "../dimensions.js";
import { createRandom } from "./random.js";
import image_tall from "../textures/tall.jpg";
import image_skull from "../textures/skull.jpg";
import image_almond from "../textures/almond.jpg";
import image_woods from "../textures/woods.jpg";
import image_dogs from "../textures/dogs.jpg";
import image_cat from "../textures/cat.jpg";
import image_quilt from "../textures/quilt.jpg";
import image_book from "../textures/book.jpg";

const art = {
  tall: image_tall,
  skull: image_skull,
  almond: image_almond,
  woods: image_woods,
  dogs: image_dogs,
  cat: image_cat,
  quilt: image_quilt,
  book: image_book,
};

// Shared scene state, material cache, procedural texture helpers, and geometry
// builders used by every module under src/scene/.
export function createSceneContext() {
  const scene = new T.Scene();
  // Reports texture loads so the room can redraw and the bake can wait.
  const loading = new T.LoadingManager();
  // Shapes that light the bake but are never drawn.
  const bakeOnly = [];
  // Footprints as [x, z, half width, half depth] in plan coordinates.
  const obstacles = [];

  const loader = new T.TextureLoader(loading);
  const materials = {};
  const roundedCache = {};

  function material(colorOrMat) {
    if (typeof colorOrMat !== "string") return colorOrMat;
    if (!materials[colorOrMat]) {
      materials[colorOrMat] = new T.MeshStandardMaterial({
        color: colorOrMat,
        roughness: 0.88,
      });
    }
    return materials[colorOrMat];
  }

  for (const name in art) {
    const map = loader.load(art[name]);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    materials[name] = new T.MeshStandardMaterial({ map, roughness: 0.8 });
    // The crops were photographed in dim light. Lift them before lighting them again.
    materials[name].color.setScalar(1.6);
  }

  function texture(draw, w = 512, h = 512, seed = 1) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"), w, h, createRandom(seed));
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }

  function grain(color, scale, seed = 1) {
    const map = texture(
      (g, w, h, rand) => {
        g.fillStyle = color;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 34000; i++) {
          g.fillStyle = i % 2 ? "#ffffff16" : "#00000022";
          g.fillRect(rand() * w, rand() * h, scale, 1);
        }
      },
      512,
      512,
      seed,
    );
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(2, 2);
    return new T.MeshStandardMaterial({ map });
  }

  const charcoal = grain("#53515a", 2, 101);
  const teal = grain("#91b9bf", 3, 102);
  const red = grain("#992f39", 3, 103);
  const wood = grain("#b88a55", 24, 104);
  const dark = "#272329";
  const black = "#16161b";
  const white = "#f6f2e7";
  const wall = "#e9dfcb";
  const gold = "#b88545";
  const mahogany = "#4f3a33";

  // Unlit materials shine in the bake. `power` sets the light they give out
  // there and `shown` sets how bright the surface itself looks in the room.
  function glow(color, power = 1, shown = 1) {
    const mat = new T.MeshBasicMaterial({ color });
    mat.color.multiplyScalar(shown);
    mat.userData.power = power / shown;
    return mat;
  }

  // Glossy dark surfaces reflect the room. See the capture in room.js.
  const glossy = [
    Object.assign(material(black), { roughness: 0.5 }),
    Object.assign(material(dark), { roughness: 0.6 }),
    Object.assign(material(mahogany), { roughness: 0.55 }),
  ];

  function addMesh(parent, geometry, colorOrMat, x, y, z) {
    const mesh = new T.Mesh(geometry, material(colorOrMat));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function addGroup(parent, x, y, z, ry = 0) {
    const grp = new T.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = ry;
    parent.add(grp);
    return grp;
  }

  const cube = new T.BoxGeometry();
  const plane = new T.PlaneGeometry();
  const ball = new T.SphereGeometry(1, 24, 16);
  const tube = new T.CylinderGeometry(1, 1, 1, 24);

  function addBox(parent, x, y, z, w, h, d, colorOrMat, r = 0) {
    const key = [w, h, d, r];
    const shape = r
      ? (roundedCache[key] ??= new RoundedBoxGeometry(w, h, d, 3, r))
      : cube;
    const mesh = addMesh(parent, shape, colorOrMat, x, y, z);
    if (!r) mesh.scale.set(w, h, d);
    return mesh;
  }

  function addPlane(parent, x, y, z, w, h, colorOrMat, rx = 0) {
    const mesh = addMesh(parent, plane, colorOrMat, x, y, z);
    mesh.scale.set(w, h, 1);
    mesh.rotation.x = rx;
    return mesh;
  }

  function addCylinder(parent, x, y, z, r, h, colorOrMat) {
    const mesh = addMesh(parent, tube, colorOrMat, x, y, z);
    mesh.scale.set(r, h, r);
    return mesh;
  }

  function addEllipsoid(parent, x, y, z, w, h, d, colorOrMat) {
    const mesh = addMesh(parent, ball, colorOrMat, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }

  function addSegment(parent, from, to, r, colorOrMat) {
    const start = new T.Vector3(...from);
    const end = new T.Vector3(...to);
    const mesh = addCylinder(
      parent,
      0,
      0,
      0,
      r,
      start.distanceTo(end),
      colorOrMat,
    );
    mesh.position.lerpVectors(start, end, 0.5);
    mesh.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      end.sub(start).normalize(),
    );
    return mesh;
  }

  function addObstacle(x, z, w, d) {
    obstacles.push([x, z, w / 2, d / 2]);
  }

  scene.scale.set(sx, 1, sz);

  return {
    scene,
    loading,
    bakeOnly,
    obstacles,
    glossy,
    palette: {
      charcoal,
      teal,
      red,
      wood,
      dark,
      black,
      white,
      wall,
      gold,
      mahogany,
    },
    material,
    glow,
    texture,
    grain,
    addMesh,
    addGroup,
    addBox,
    addPlane,
    addCylinder,
    addEllipsoid,
    addSegment,
    addObstacle,
    PI: Math.PI,
    HALF_PI: Math.PI / 2,
  };
}
