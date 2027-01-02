# 06 · A starter kit for model projects

To think about, not agreed or started as of 2 January 2027. The living room and the shipping container solved the same problems twice. The next project, or more rooms of the house, should not start from nothing.

## What both projects already share

| Part | Living room | Container | For the kit |
| --- | --- | --- | --- |
| Build and development server, one offline page | `tools/build.js` | `build.js` | Same code, other names |
| Browser test without dependencies | `tests/browser.js` | `tests/browser.js` | Share the Chrome part, keep each project's checks |
| Options in one list, named in the address | `cat-furniture.js`, one idea | `options.js`, full | Take the container's |
| Option checks | | `options.test.js` | Take it |
| Model users | `walker.js` | `hen.js` | Take `walker.js` |
| Sizes grouped by source | `dimensions.js` | `dimensions.js` | Take the container's labels |
| Walking, views and touch controls | `room.js` | `main.js` | Compare before choosing |
| Baked light | `tools/bake/` | | Optional, for rooms that stay put |

## Smallest useful version

1. Move `hen.js` on to `walker.js` in the container project. If one walker serves a hen and a cat, it is ready to share.
2. Put the shared files in a template folder next to the build skill, with one plain room and one option that pass every check.
3. Have the build skill start from it.
4. Use it for the next room before adding anything else.

It is done when a new project has a walkable box, an option, a model user and passing tests before any modeling starts. It has failed if the next project deletes most of it.

## Outside projects

Looked at on 1 January 2027 by reading their READMEs and a few skills. Nothing was installed or run.

| Project | What it is | For us |
| --- | --- | --- |
| [Blender Agent Skills](https://github.com/EL4CTEO/blender-skills) (MIT) | 28 skills and 45 command-line tools for Blender | **Try one part.** Its asset check looks for floating parts, flipped normals and overlapping faces, and says what it skipped. Useful when a hero object is made in Blender |
| [MengTo Skills](https://github.com/MengTo/Skills) (MIT) | A large collection for web pages, games and Three.js | **Borrow ideas.** The wood, cloth and workspace lighting skills are the closest match to the plastic look. The wood one patches shaders for the older WebGL renderer, so its code would need rewriting for the WebGPU renderer here |
| [nanolize](https://github.com/NVlabs/nanolize) (Apache-2.0) | Shortens code, and turns a brief into a video | **Skip for now.** The advertised 68.7% fewer tokens is its own result for making videos from code |
| [C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles) (MIT) | Short films in many styles, drawn by C++ | **Skip.** It is about style and film, and these are places to walk around in |

None of the four tests whether a design works for whoever will use it. That part is ours to build.

The plastic look has known causes here, listed in [fidelity techniques](../docs/fidelity-techniques.md): most surfaces have color but no bump or roughness. Fixing that on one object, such as the couch, would show more than installing a collection. Judge it with matched pictures, as in [plan 03](03-fidelity.md).
