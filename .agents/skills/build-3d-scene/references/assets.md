# Ready-made assets

Use them for things nobody will measure: ground, grass, plants, rocks, trees, fencing, sky, and surfaces such as rust or plaster. Build the subject of the scene from its own measurements. Someone else's scan has the wrong size, and it is hard to open a door in it or cover it with something new.

Look here before writing code for grass, bark or clouds.

## Where to look

Licences decide where the files may go, so settle this before choosing.

| Library | Licence | Files in a public repository or page |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/license), models, surfaces and skies | CC0 | Yes |
| [ambientCG](https://docs.ambientcg.com/license/), mostly surfaces | CC0 | Yes |
| [Megascans on Fab](https://www.fab.com/eula), a large scanned library, free since November 2026 and usable outside Unreal | Fab's own | The licence summary bars passing files on by themselves, even for free, and allows a private repository. Treat as no until the user has read the full terms |
| Anything else | Read it for that asset | Not until you know. "Free" often means free to use and not free to pass on |

For each asset keep its name, page, author, licence and date in a list beside the files. If a CC0 library has something close enough, prefer it.

## Find and fetch

Poly Haven answers without an account. It asks that every request name the app in a `User-Agent`. Use the project's purpose, with nothing personal in it.

```sh
curl -sA "scene-builder/1.0" "https://api.polyhaven.com/assets?type=models" > models.json
curl -sA "scene-builder/1.0" "https://api.polyhaven.com/info/container_side"
curl -sA "scene-builder/1.0" "https://api.polyhaven.com/files/container_side"
```

- The type is `models`, `textures` or `hdris`. Search the saved list by `tags`, `category` and `description` with a script. Do not print it, because it is long.
- `info` has the real size in millimetres under `dimensions`, and `polycount` for models.
- `files` gives a link and a size in bytes for every resolution. A model is under `gltf`, and its `include` names the other files it needs. Save those at the paths given there, beside the `.gltf`. A surface needs `Diffuse`, `nor_gl` and `arm` as JPG. A sky is under `hdri`.

Show the user the names, sources and total size, and get a yes before downloading. Open each preview picture yourself first. A name does not say whether the grass is green or dead.

## Fit it to the scene

- **Size.** Measure the loaded model's box against a real one. Repeat a surface by the wall's length divided by the real width of the picture. Match ribs, planks or bricks to the counted number. If they do not fit, model them and use a plain surface.
- **Surface pictures in Three.js.** The color picture is sRGB and the others are not. Use the `gl` normal map, not `dx`. One `arm` picture serves as `aoMap`, `roughnessMap` and `metalnessMap`.
- **Open or closed.** Leaves and many scans have no back. Draw leaves on both sides. Do not stand where the missing side of a scan shows.
- **Color.** Tone it towards the site photos. Mixed libraries look pasted together until their brightness and greens agree.
- **Repeats.** Use one plant many times through `InstancedMesh`, in patches of a few metres. Each `InstancedMesh` is skipped or drawn as a whole, so one that covers the field is always drawn. Turn and scale each copy, from a fixed seed.
- **Arrangement.** Plants grow in clumps, thicker along walls and fences and thinner where people walk or drive. Even spacing looks false.

## Keep it small

Set a download limit with the user before choosing, and count against it. Start at 1K and go up only for what the viewer gets close to.

| Example from Poly Haven | 1K | 2K | 4K |
| --- | --- | --- | --- |
| Metal wall, three JPG pictures | 1.6 MB | 6.3 MB | 28 MB |
| Grass clump, model and pictures | 1.5 MB | 4.8 MB | 16 MB |
| Sky, HDR | 1.6 MB | 6.5 MB | 26 MB |

- WebP makes the download smaller but not the memory used. A 2K picture takes about 22 MB once it is open, so a phone can fail on a small download. KTX2 pictures stay small in memory.
- Packing files into one offline page makes them a third larger.
- [glTF Transform](https://gltf-transform.dev/cli) reports what a model holds with `inspect` and shrinks it with `optimize`. Look at the model again afterwards.
